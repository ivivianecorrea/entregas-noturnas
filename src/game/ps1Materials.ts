import * as THREE from 'three';

export const PS1_WORLD_LIGHT_COUNT = 10;

export type Ps1SeasonRole =
  | 'none'
  | 'ground'
  | 'road'
  | 'roof'
  | 'foliage'
  | 'shrub'
  | 'flower'
  | 'water';

export interface Ps1Uniforms {
  uTime: { value: number };
  uPs1Jitter: { value: number };
  uPs1Affine: { value: number };
  uSnapResolution: { value: THREE.Vector2 };
  uHemiViewDir: { value: THREE.Vector3 };
  uHemiSkyColor: { value: THREE.Color };
  uHemiGroundColor: { value: THREE.Color };
  uHemiIntensity: { value: number };
  uSunViewDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uSunIntensity: { value: number };
  uLanternViewPos: { value: THREE.Vector3 };
  uLanternColor: { value: THREE.Color };
  uLanternIntensity: { value: number };
  uLanternRadius: { value: number };
  uWorldLightViewPos: { value: THREE.Vector3[] };
  uWorldLightColors: { value: THREE.Color[] };
  uWorldLightIntensities: { value: number[] };
  uWorldLightRadii: { value: number[] };
  uMaxWorldLights: { value: number };
  uSeasonWeights: { value: THREE.Vector4 };
  uSnowCoverage: { value: number };
}

export function createPs1Uniforms(): Ps1Uniforms {
  return {
    uTime: { value: 0 },
    uPs1Jitter: { value: 1.0 },
    uPs1Affine: { value: 0.85 },
    uSnapResolution: { value: new THREE.Vector2(320, 240) },
    uHemiViewDir: { value: new THREE.Vector3(0, 1, 0) },
    uHemiSkyColor: { value: new THREE.Color(0xb8966e) },
    uHemiGroundColor: { value: new THREE.Color(0x2f3b26) },
    uHemiIntensity: { value: 0.72 },
    uSunViewDir: { value: new THREE.Vector3(0.4, 0.7, -0.5).normalize() },
    uSunColor: { value: new THREE.Color(0xffc673) },
    uSunIntensity: { value: 1.45 },
    uLanternViewPos: { value: new THREE.Vector3(0.28, -0.18, -0.5) },
    uLanternColor: { value: new THREE.Color(0xff9a3d) },
    uLanternIntensity: { value: 3.5 },
    uLanternRadius: { value: 24.0 },
    uWorldLightViewPos: { value: Array.from({ length: PS1_WORLD_LIGHT_COUNT }, () => new THREE.Vector3()) },
    uWorldLightColors: { value: Array.from({ length: PS1_WORLD_LIGHT_COUNT }, () => new THREE.Color(0xffaa55)) },
    uWorldLightIntensities: { value: Array.from({ length: PS1_WORLD_LIGHT_COUNT }, () => 0) },
    uWorldLightRadii: { value: Array.from({ length: PS1_WORLD_LIGHT_COUNT }, () => 0) },
    uMaxWorldLights: { value: PS1_WORLD_LIGHT_COUNT },
    uSeasonWeights: { value: new THREE.Vector4(1, 0, 0, 0) },
    uSnowCoverage: { value: 0 },
  };
}

function makePixelCanvas(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  transparent = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  if (transparent) {
    ctx.clearRect(0, 0, size, size);
  }
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function hash2d(x: number, y: number, seed = 1337): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

export interface Ps1ShaderOptions {
  snapScale?: number;
  affineScale?: number;
  windSwayAmp?: number;
  windSwaySpeed?: number;
  glowPulseAmp?: number;
  isLakeWater?: boolean;
  cutoutHole?: { x: number; z: number; radius: number };
  flatFacet?: boolean;
  facetAmbient?: [number, number, number];
  neutralLightBlend?: number;
  seasonRole?: Ps1SeasonRole;
}

/**
 * Upgrades a MeshLambertMaterial into an authentic PS1 (PSX) surface shader:
 * 1. Clip-space integer grid vertex snapping (GTE precision jitter)
 * 2. Perspective-uncorrected affine texture UV interpolation (noperspective equivalent)
 * 3. Per-vertex Gouraud diffuse lighting (hemisphere + directional + flickering lantern point light + town lights)
 * 4. Optional seasonal tint & procedural snow accumulation driven by uSeasonWeights / uSnowCoverage
 */
export function applyPs1Shader(
  material: THREE.MeshLambertMaterial,
  uniforms: Ps1Uniforms,
  options: Ps1ShaderOptions = {}
): THREE.MeshLambertMaterial {
  const snapScale = options.snapScale ?? 1.0;
  const affineScale = options.affineScale ?? 1.0;
  const windAmp = options.windSwayAmp ?? 0;
  const windSpeed = options.windSwaySpeed ?? 1.8;
  const glowAmp = options.glowPulseAmp ?? 0;
  const isLakeWater = Boolean(options.isLakeWater);
  const flatFacet = Boolean(options.flatFacet);
  const facetAmbient = options.facetAmbient;
  const neutralLightBlend = Math.max(0, Math.min(1, options.neutralLightBlend ?? 0));
  const cutoutHole = options.cutoutHole;
  const seasonRole: Ps1SeasonRole = options.seasonRole ?? 'none';
  const hasSeason = seasonRole !== 'none';
  const cutoutKey = cutoutHole
    ? `-${cutoutHole.x.toFixed(2)}-${cutoutHole.z.toFixed(2)}-${cutoutHole.radius.toFixed(2)}`
    : '';
  const facetKey = flatFacet
    ? `-ff-${neutralLightBlend.toFixed(2)}-${facetAmbient ? facetAmbient.map((c) => c.toFixed(2)).join('_') : '0'}`
    : '';
  material.dithering = false;
  material.customProgramCacheKey = () =>
    `ps1-x-v5-${snapScale.toFixed(2)}-${affineScale.toFixed(2)}-${windAmp.toFixed(3)}-${windSpeed.toFixed(2)}-${glowAmp.toFixed(2)}-${isLakeWater ? 1 : 0}-${seasonRole}${cutoutKey}${facetKey}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uPs1Jitter = uniforms.uPs1Jitter;
    shader.uniforms.uPs1Affine = uniforms.uPs1Affine;
    shader.uniforms.uSnapResolution = uniforms.uSnapResolution;
    shader.uniforms.uHemiViewDir = uniforms.uHemiViewDir;
    shader.uniforms.uHemiSkyColor = uniforms.uHemiSkyColor;
    shader.uniforms.uHemiGroundColor = uniforms.uHemiGroundColor;
    shader.uniforms.uHemiIntensity = uniforms.uHemiIntensity;
    shader.uniforms.uSunViewDir = uniforms.uSunViewDir;
    shader.uniforms.uSunColor = uniforms.uSunColor;
    shader.uniforms.uSunIntensity = uniforms.uSunIntensity;
    shader.uniforms.uLanternViewPos = uniforms.uLanternViewPos;
    shader.uniforms.uLanternColor = uniforms.uLanternColor;
    shader.uniforms.uLanternIntensity = uniforms.uLanternIntensity;
    shader.uniforms.uLanternRadius = uniforms.uLanternRadius;
    shader.uniforms.uWorldLightViewPos = uniforms.uWorldLightViewPos;
    shader.uniforms.uWorldLightColors = uniforms.uWorldLightColors;
    shader.uniforms.uWorldLightIntensities = uniforms.uWorldLightIntensities;
    shader.uniforms.uWorldLightRadii = uniforms.uWorldLightRadii;
    shader.uniforms.uMaxWorldLights = uniforms.uMaxWorldLights;
    shader.uniforms.uSeasonWeights = uniforms.uSeasonWeights;
    shader.uniforms.uSnowCoverage = uniforms.uSnowCoverage;

    shader.vertexShader =
      `
      uniform float uTime;
      uniform float uPs1Jitter;
      uniform vec2 uSnapResolution;
      uniform vec3 uHemiViewDir;
      uniform vec3 uHemiSkyColor;
      uniform vec3 uHemiGroundColor;
      uniform float uHemiIntensity;
      uniform vec3 uSunViewDir;
      uniform vec3 uSunColor;
      uniform float uSunIntensity;
      uniform vec3 uLanternViewPos;
      uniform vec3 uLanternColor;
      uniform float uLanternIntensity;
      uniform float uLanternRadius;
      uniform vec3 uWorldLightViewPos[${PS1_WORLD_LIGHT_COUNT}];
      uniform vec3 uWorldLightColors[${PS1_WORLD_LIGHT_COUNT}];
      uniform float uWorldLightIntensities[${PS1_WORLD_LIGHT_COUNT}];
      uniform float uWorldLightRadii[${PS1_WORLD_LIGHT_COUNT}];
      uniform int uMaxWorldLights;
      varying vec3 vPs1Gouraud;
      varying float vPs1ClipW;
      #ifdef USE_MAP
        varying vec2 vPs1AffineMapUv;
      #endif
      #ifdef USE_EMISSIVEMAP
        varying vec2 vPs1AffineEmissiveUv;
      #endif
      ${isLakeWater ? 'attribute float aWaterDepth;\nvarying float vWaterDepth;\nvarying float vLakeRipple;' : ''}
      ${flatFacet ? 'attribute vec3 aFacetCenter;' : ''}
      ${glowAmp > 0 ? 'varying float vGlowPulse;' : ''}
      ${cutoutHole ? 'varying vec2 vPs1CutoutXZ;' : ''}
      ${hasSeason ? 'varying vec3 vSeasonWorldPos;\nvarying float vSeasonWorldUp;' : ''}
      ` + shader.vertexShader;

    if (windAmp > 0 || isLakeWater || glowAmp > 0) {
      const swaySnippet =
        windAmp > 0
          ? `
          float ps1SwayH = max(0.0, transformed.y);
          float ps1SwayPh = uTime * ${windSpeed.toFixed(2)} + position.x * 2.1 + position.z * 1.7;
          #ifdef USE_INSTANCING
            ps1SwayPh += instanceMatrix[3][0] * 0.73 + instanceMatrix[3][2] * 0.59;
          #endif
          transformed.x += sin(ps1SwayPh) * ${windAmp.toFixed(4)} * ps1SwayH;
          transformed.z += cos(ps1SwayPh * 0.85) * ${(windAmp * 0.72).toFixed(4)} * ps1SwayH;
          `
          : '';
      const waterSnippet = isLakeWater
        ? `
          vWaterDepth = aWaterDepth;
          float lakeWave = sin(uTime * 1.65 + position.x * 0.85 + position.z * 0.72) * 0.018
            + cos(uTime * 1.15 - position.x * 0.52 + position.z * 0.95) * 0.012;
          transformed.y += lakeWave * smoothstep(0.02, 0.25, aWaterDepth);
          vLakeRipple = lakeWave;
          `
        : '';
      const glowSnippet =
        glowAmp > 0
          ? `
          float glowPh = uTime * 2.3 + position.x * 0.8 + position.z * 1.1;
          #ifdef USE_INSTANCING
            glowPh += instanceMatrix[3][0] * 0.45 + instanceMatrix[3][2] * 0.67;
          #endif
          vGlowPulse = 1.0 + ${glowAmp.toFixed(3)} * sin(glowPh);
          `
          : '';
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        ${swaySnippet}
        ${waterSnippet}
        ${glowSnippet}
        `
      );
    }

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      #include <project_vertex>
      ${cutoutHole ? 'vPs1CutoutXZ = (modelMatrix * vec4(transformed, 1.0)).xz;' : ''}
      ${
        hasSeason
          ? `
          vec4 ps1SeasonWorld = vec4(transformed, 1.0);
          vec3 ps1SeasonObjN = normal;
          #ifdef USE_INSTANCING
            ps1SeasonWorld = instanceMatrix * ps1SeasonWorld;
            ps1SeasonObjN = mat3(instanceMatrix) * ps1SeasonObjN;
          #endif
          vSeasonWorldPos = (modelMatrix * ps1SeasonWorld).xyz;
          vSeasonWorldUp = normalize(mat3(modelMatrix) * ps1SeasonObjN).y;
          `
          : ''
      }

      // 1. Per-vertex Gouraud (or uniform per-facet centroid when flatFacet) lighting in view space
      vec3 gNormal = normalize(transformedNormal);
      ${flatFacet ? 'vec3 gLightPos = (modelViewMatrix * vec4(aFacetCenter, 1.0)).xyz;' : 'vec3 gLightPos = mvPosition.xyz;'}
      float hemiW = 0.5 * dot(gNormal, normalize(uHemiViewDir)) + 0.5;
      vec3 gLight = mix(uHemiGroundColor, uHemiSkyColor, hemiW) * uHemiIntensity;

      float sunNdotL = max(dot(gNormal, normalize(uSunViewDir)), 0.0);
      gLight += uSunColor * uSunIntensity * sunNdotL;

      if (uLanternRadius > 0.01 && uLanternIntensity > 0.001) {
        vec3 toLantern = uLanternViewPos - gLightPos;
        float lDist = length(toLantern);
        if (lDist < uLanternRadius) {
          vec3 lDir = toLantern / max(lDist, 0.0001);
          float atten = clamp(1.0 - lDist / uLanternRadius, 0.0, 1.0);
          atten = atten * atten;
          float nDotL = max(dot(gNormal, lDir), 0.0);
          float wrapDot = max(0.0, dot(gNormal, lDir) * 0.72 + 0.28);
          gLight += uLanternColor * uLanternIntensity * atten * mix(nDotL, wrapDot, ${flatFacet ? '0.18' : '0.35'});
        }
      }

      for (int i = 0; i < ${PS1_WORLD_LIGHT_COUNT}; i++) {
        if (i >= uMaxWorldLights) break;
        float pRad = uWorldLightRadii[i];
        if (pRad > 0.01) {
          vec3 toP = uWorldLightViewPos[i] - gLightPos;
          float pDist = length(toP);
          if (pDist < pRad) {
            vec3 pDir = toP / max(pDist, 0.0001);
            float pAtten = clamp(1.0 - pDist / pRad, 0.0, 1.0);
            pAtten = pAtten * pAtten;
            float pNdotL = max(dot(gNormal, pDir), 0.0);
            gLight += uWorldLightColors[i] * uWorldLightIntensities[i] * pAtten * (pNdotL * ${flatFacet ? '0.88 + 0.12' : '0.8 + 0.2'});
          }
        }
      }
      ${
        flatFacet
          ? `
          ${
            neutralLightBlend > 0
              ? `float gLuma = dot(gLight, vec3(0.299, 0.587, 0.114));
          gLight = mix(gLight, vec3(gLuma), ${neutralLightBlend.toFixed(3)});`
              : ''
          }
          ${
            facetAmbient
              ? `gLight += vec3(${facetAmbient[0].toFixed(3)}, ${facetAmbient[1].toFixed(3)}, ${facetAmbient[2].toFixed(3)});`
              : ''
          }
          gLight = min(gLight, vec3(1.85));
          `
          : ''
      }
      vPs1Gouraud = gLight;

      // 2. PS1 Clip-Space Vertex Snapping (integer screen-grid rounding)
      if (uPs1Jitter > 0.01) {
        vec4 snapped = gl_Position;
        float wSafe = (snapped.w >= 0.0) ? max(0.0001, snapped.w) : min(-0.0001, snapped.w);
        vec3 ndc = snapped.xyz / wSafe;
        vec2 grid = max(vec2(64.0, 48.0), uSnapResolution * 0.5);
        vec2 snappedXY = floor(ndc.xy * grid + 0.5) / grid;
        ndc.xy = mix(ndc.xy, snappedXY, clamp(uPs1Jitter * ${snapScale.toFixed(2)}, 0.0, 1.0));
        gl_Position = vec4(ndc * wSafe, snapped.w);
      }

      // 3. Affine Texture Coordinate Preparation (uv * clipW)
      float ps1W = (gl_Position.w >= 0.0) ? max(0.0001, gl_Position.w) : 0.0001;
      vPs1ClipW = ps1W;
      #ifdef USE_MAP
        vPs1AffineMapUv = vMapUv * ps1W;
      #endif
      #ifdef USE_EMISSIVEMAP
        vPs1AffineEmissiveUv = vEmissiveMapUv * ps1W;
      #endif
      `
    );

    shader.fragmentShader =
      `
      uniform float uPs1Affine;
      uniform vec4 uSeasonWeights;
      uniform float uSnowCoverage;
      varying vec3 vPs1Gouraud;
      varying float vPs1ClipW;
      #ifdef USE_MAP
        varying vec2 vPs1AffineMapUv;
      #endif
      #ifdef USE_EMISSIVEMAP
        varying vec2 vPs1AffineEmissiveUv;
      #endif
      ${isLakeWater ? 'varying float vWaterDepth;\nvarying float vLakeRipple;' : ''}
      ${glowAmp > 0 ? 'varying float vGlowPulse;' : ''}
      ${cutoutHole ? 'varying vec2 vPs1CutoutXZ;' : ''}
      ${hasSeason ? 'varying vec3 vSeasonWorldPos;\nvarying float vSeasonWorldUp;' : ''}
      ` + shader.fragmentShader;

    const seasonFragmentSnippet = (() => {
      if (!hasSeason) return '';
      const baseNoise = `
        vec2 sCell = floor(vSeasonWorldPos.xz * 2.2);
        float sNoise = fract(sin(dot(sCell, vec2(12.9898, 78.233))) * 43758.5453);
        float sPatch = fract(sin(dot(floor(vSeasonWorldPos.xz * 0.24), vec2(37.17, 91.53))) * 24634.6345);
        vec3 snowTone = mix(vec3(0.84, 0.90, 0.97), vec3(0.97, 0.985, 1.0), 0.4 + 0.6 * sNoise);
        float snowRamp = smoothstep(0.05, 0.85, uSnowCoverage);
      `;
      if (seasonRole === 'ground') {
        return `
          ${baseNoise}
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.07, 1.18, 0.92), uSeasonWeights.x * 0.72);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.94, 1.05, 0.78), uSeasonWeights.y * 0.68);
          vec3 autumnGround = mix(vec3(0.46, 0.30, 0.16), vec3(0.66, 0.38, 0.15), sPatch);
          diffuseColor.rgb = mix(diffuseColor.rgb, autumnGround * (0.72 + 0.45 * sNoise), uSeasonWeights.z * 0.64);
          float gUp = smoothstep(-0.18, 0.26, vSeasonWorldUp);
          diffuseColor.rgb = mix(diffuseColor.rgb, snowTone, snowRamp * gUp * 0.93);
        `;
      }
      if (seasonRole === 'road') {
        return `
          ${baseNoise}
          vec3 autumnRoadTint = mix(vec3(0.68, 0.48, 0.28), vec3(0.56, 0.36, 0.20), sPatch);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * autumnRoadTint * 1.45, uSeasonWeights.z * 0.28);
          float rUp = smoothstep(0.04, 0.55, vSeasonWorldUp);
          float roadSnowMask = snowRamp * rUp * (0.64 + 0.24 * sPatch);
          diffuseColor.rgb = mix(diffuseColor.rgb, snowTone, clamp(roadSnowMask, 0.0, 0.88));
        `;
      }
      if (seasonRole === 'roof') {
        return `
          ${baseNoise}
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04, 0.92, 0.78), uSeasonWeights.z * 0.22);
          float roofUp = smoothstep(0.14, 0.58, vSeasonWorldUp);
          diffuseColor.rgb = mix(diffuseColor.rgb, snowTone, snowRamp * roofUp * 0.94);
        `;
      }
      if (seasonRole === 'foliage') {
        return `
          ${baseNoise}
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.06, 1.18, 0.90), uSeasonWeights.x * 0.66);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.88, 1.08, 0.74), uSeasonWeights.y * 0.62);
          vec3 autA = vec3(0.88, 0.39, 0.12);
          vec3 autB = vec3(0.92, 0.64, 0.16);
          vec3 autC = vec3(0.68, 0.22, 0.12);
          vec3 autTone = sPatch < 0.34 ? autA : (sPatch < 0.68 ? autB : autC);
          float lumF = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          vec3 autColored = autTone * (0.58 + lumF * 0.92);
          diffuseColor.rgb = mix(diffuseColor.rgb, autColored, uSeasonWeights.z * 0.88);
          float fUp = smoothstep(-0.02, 0.52, vSeasonWorldUp);
          vec3 winterNeedle = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.35))) * vec3(0.68, 0.78, 0.86), uSeasonWeights.w * 0.55);
          diffuseColor.rgb = mix(winterNeedle, snowTone, snowRamp * fUp * 0.91);
        `;
      }
      if (seasonRole === 'shrub') {
        return `
          ${baseNoise}
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.08, 1.18, 0.92), uSeasonWeights.x * 0.64);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.90, 1.06, 0.75), uSeasonWeights.y * 0.58);
          vec3 autShrub = mix(vec3(0.76, 0.36, 0.14), vec3(0.84, 0.56, 0.18), sPatch);
          float lumS = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          diffuseColor.rgb = mix(diffuseColor.rgb, autShrub * (0.62 + lumS * 0.85), uSeasonWeights.z * 0.80);
          float shUp = smoothstep(-0.05, 0.50, vSeasonWorldUp);
          diffuseColor.rgb = mix(diffuseColor.rgb, snowTone, snowRamp * shUp * 0.88);
        `;
      }
      if (seasonRole === 'flower') {
        return `
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.14, 1.12, 1.06), uSeasonWeights.x * 0.65);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.98, 0.78, 0.56), uSeasonWeights.z * 0.38);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.92, 0.98), clamp(uSnowCoverage * 0.65, 0.0, 0.75));
        `;
      }
      if (seasonRole === 'water') {
        return `
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.92, 1.08, 0.96), uSeasonWeights.y * 0.25);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.68, 0.84, 0.96), clamp(uSnowCoverage * 0.44, 0.0, 0.52));
        `;
      }
      return '';
    })();

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      ${
        cutoutHole
          ? `
          vec2 ps1HoleDelta = vPs1CutoutXZ - vec2(${cutoutHole.x.toFixed(4)}, ${cutoutHole.z.toFixed(4)});
          if (dot(ps1HoleDelta, ps1HoleDelta) < ${(cutoutHole.radius * cutoutHole.radius).toFixed(5)}) discard;
          `
          : ''
      }
      #ifdef USE_MAP
        vec2 ps1MapUv = mix(vMapUv, vPs1AffineMapUv / max(vPs1ClipW, 0.0001), clamp(uPs1Affine * ${affineScale.toFixed(2)}, 0.0, 1.0));
        vec4 sampledDiffuseColor = texture2D( map, ps1MapUv );
        #ifdef DECODE_VIDEO_TEXTURE
          sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
        #endif
        diffuseColor *= sampledDiffuseColor;
      #endif
      ${
        isLakeWater
          ? `
          // Gradiente visual por profundidade: margem rasa clara/translúcida -> centro fundo escuro/opaco
          float dNorm = clamp(vWaterDepth, 0.0, 1.0);
          vec3 shallowCol = vec3(0.32, 0.78, 0.74);
          vec3 midCol = vec3(0.11, 0.40, 0.56);
          vec3 deepCol = vec3(0.035, 0.11, 0.28);
          vec3 bathyCol = mix(shallowCol, midCol, smoothstep(0.0, 0.42, dNorm));
          bathyCol = mix(bathyCol, deepCol, smoothstep(0.34, 0.94, dNorm));
          float foamBand = (1.0 - smoothstep(0.0, 0.09, dNorm)) * 0.34;
          float crest = smoothstep(0.010, 0.026, vLakeRipple) * 0.16;
          diffuseColor.rgb = mix(diffuseColor.rgb * bathyCol, vec3(0.76, 0.93, 0.93), clamp(foamBand + crest, 0.0, 0.55));
          diffuseColor.a = mix(0.38, 0.92, smoothstep(0.0, 0.78, dNorm));
          `
          : ''
      }
      ${seasonFragmentSnippet}
      `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #ifdef USE_EMISSIVEMAP
        vec2 ps1EmissiveUv = mix(vEmissiveMapUv, vPs1AffineEmissiveUv / max(vPs1ClipW, 0.0001), clamp(uPs1Affine * ${affineScale.toFixed(2)}, 0.0, 1.0));
        vec4 emissiveColor = texture2D( emissiveMap, ps1EmissiveUv );
        totalEmissiveRadiance *= emissiveColor.rgb;
      #endif
      ${glowAmp > 0 ? 'totalEmissiveRadiance *= vGlowPulse;' : ''}
      `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      `reflectedLight.directDiffuse = diffuseColor.rgb * vPs1Gouraud;`
    );
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', '');
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '');
  };

  return material;
}

export interface Ps1PostPass {
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  material: THREE.ShaderMaterial;
  setInputTexture: (tex: THREE.Texture) => void;
  dispose: () => void;
}

/**
 * Fullscreen PS1 framebuffer post-process:
 * Converts linear scene buffer -> display sRGB -> Bayer 4x4 ordered dithering -> 15-bit RGB (32 levels/channel) quantization.
 */
export function createPs1PostPass(): Ps1PostPass {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      uDitherStrength: { value: 0.92 },
      uColorLevels: { value: 31.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uDitherStrength;
      uniform float uColorLevels;
      varying vec2 vUv;

      float bayer4x4(vec2 pos) {
        int x = int(mod(pos.x, 4.0));
        int y = int(mod(pos.y, 4.0));
        int idx = x + y * 4;
        float m = 0.0;
        if (idx == 0) m = 0.0;
        else if (idx == 1) m = 8.0;
        else if (idx == 2) m = 2.0;
        else if (idx == 3) m = 10.0;
        else if (idx == 4) m = 12.0;
        else if (idx == 5) m = 4.0;
        else if (idx == 6) m = 14.0;
        else if (idx == 7) m = 6.0;
        else if (idx == 8) m = 3.0;
        else if (idx == 9) m = 11.0;
        else if (idx == 10) m = 1.0;
        else if (idx == 11) m = 9.0;
        else if (idx == 12) m = 15.0;
        else if (idx == 13) m = 7.0;
        else if (idx == 14) m = 13.0;
        else m = 5.0;
        return (m + 0.5) / 16.0 - 0.5;
      }

      vec3 linearToSrgb(vec3 c) {
        vec3 clamped = max(c, vec3(0.0));
        vec3 lo = clamped * 12.92;
        vec3 hi = 1.055 * pow(clamped, vec3(1.0 / 2.4)) - 0.055;
        return mix(lo, hi, step(vec3(0.0031308), clamped));
      }

      void main() {
        vec4 tex = texture2D(tDiffuse, vUv);
        vec3 srgb = linearToSrgb(tex.rgb);
        float dither = bayer4x4(gl_FragCoord.xy) * (uDitherStrength / uColorLevels);
        vec3 quantized = floor(clamp(srgb + dither, 0.0, 1.0) * uColorLevels + 0.5) / uColorLevels;
        gl_FragColor = vec4(quantized, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const geo = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(geo, material);
  quad.frustumCulled = false;
  scene.add(quad);

  return {
    scene,
    camera,
    material,
    setInputTexture: (tex: THREE.Texture) => {
      material.uniforms.tDiffuse.value = tex;
    },
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

export interface Ps1MaterialSet {
  uniforms: Ps1Uniforms;
  terrainMat: THREE.MeshLambertMaterial;
  roadMat: THREE.MeshLambertMaterial;
  cabinWallMat: THREE.MeshLambertMaterial;
  cabinFloorMat: THREE.MeshLambertMaterial;
  roofMat: THREE.MeshLambertMaterial;
  stoneMat: THREE.MeshLambertMaterial;
  barkMat: THREE.MeshLambertMaterial;
  foliageMat: THREE.MeshLambertMaterial;
  foliageCrossMat: THREE.MeshLambertMaterial;
  fernTuftMat: THREE.MeshLambertMaterial;
  townWallMat: THREE.MeshLambertMaterial;
  brassMat: THREE.MeshLambertMaterial;
  warmWindowMat: THREE.MeshLambertMaterial;
  waterMat: THREE.MeshLambertMaterial;
  lakeWaterMat: THREE.MeshLambertMaterial;
  lakeBedMat: THREE.MeshLambertMaterial;
  lilyPadMat: THREE.MeshLambertMaterial;
  aquaticFlowerMat: THREE.MeshLambertMaterial;
  flowerMeadowMat: THREE.MeshLambertMaterial;
  flowerForestMat: THREE.MeshLambertMaterial;
  shrubMat: THREE.MeshLambertMaterial;
  berryMat: THREE.MeshLambertMaterial;
  treeFruitMat: THREE.MeshLambertMaterial;
  wetStoneMat: THREE.MeshLambertMaterial;
  darkMirrorWaterMat: THREE.MeshLambertMaterial;
  mushroomStemMat: THREE.MeshLambertMaterial;
  mushroomCapRedMat: THREE.MeshLambertMaterial;
  mushroomCapPurpleMat: THREE.MeshLambertMaterial;
  willowRootMat: THREE.MeshLambertMaterial;
  willowVineMat: THREE.MeshLambertMaterial;
  dragonflyBodyMat: THREE.MeshLambertMaterial;
  dragonflyWingMat: THREE.MeshLambertMaterial;
  mushroomGlowMat: THREE.MeshLambertMaterial;
  mossStatueMat: THREE.MeshLambertMaterial;
  dewTrackerMat: THREE.MeshLambertMaterial;
  thornRunnerMat: THREE.MeshLambertMaterial;
  magpieFairyMat: THREE.MeshLambertMaterial;
  paleSkinMat: THREE.MeshLambertMaterial;
  darkShadowMat: THREE.MeshLambertMaterial;
  gnomeHatMat: THREE.MeshLambertMaterial;
  drownedSkinMat: THREE.MeshLambertMaterial;
  sporeBodyMat: THREE.MeshLambertMaterial;
  shadowDiscMat: THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
  makeMat: (
    params: THREE.MeshLambertMaterialParameters,
    ps1Opts?: Ps1ShaderOptions
  ) => THREE.MeshLambertMaterial;
  dispose: () => void;
}

export function createPs1MaterialSet(uniforms: Ps1Uniforms): Ps1MaterialSet {
  const extraMaterials: THREE.Material[] = [];

  // 1. Mossy night forest floor (32x32 nearest-neighbor)
  const mossTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 11);
        const tuft = hash2d(Math.floor(x / 2), Math.floor(y / 2), 29);
        if (n > 0.84) ctx.fillStyle = '#2d4736';
        else if (tuft > 0.62) ctx.fillStyle = '#1e332a';
        else if (n < 0.16) ctx.fillStyle = '#121f21';
        else ctx.fillStyle = '#182b26';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  mossTex.repeat.set(28, 28);

  // 2. Cobblestone path texture (32x32)
  const cobbleTex = makePixelCanvas(32, (ctx, s) => {
    ctx.fillStyle = '#1b1d2b';
    ctx.fillRect(0, 0, s, s);
    for (let row = 0; row < 4; row++) {
      const offset = (row % 2) * 4;
      for (let col = 0; col < 4; col++) {
        const bx = (col * 8 + offset) % s;
        const by = row * 8;
        const n = hash2d(col, row, 71);
        ctx.fillStyle = n > 0.6 ? '#3e4259' : n > 0.25 ? '#31354a' : '#282c3d';
        ctx.fillRect(bx + 1, by + 1, 6, 6);
        ctx.fillStyle = '#4f556f';
        ctx.fillRect(bx + 1, by + 1, 5, 1);
      }
    }
  });
  cobbleTex.repeat.set(2, 16);

  // 3. Aged Cabin Wood Planks (32x32)
  const woodTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      const plankIdx = Math.floor(y / 8);
      const seam = y % 8 === 0;
      for (let x = 0; x < s; x++) {
        if (seam) {
          ctx.fillStyle = '#1e1312';
        } else {
          const grain = hash2d(Math.floor(x / 2), y, 45 + plankIdx);
          ctx.fillStyle = grain > 0.72 ? '#5c3c2e' : grain > 0.35 ? '#4a2f25' : '#3a231c';
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  woodTex.repeat.set(2, 2);

  // 4. Slate Shingle Roof (32x32)
  const roofTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      const row = Math.floor(y / 6);
      for (let x = 0; x < s; x++) {
        const col = Math.floor((x + (row % 2) * 4) / 8);
        const border = y % 6 === 0 || (x + (row % 2) * 4) % 8 === 0;
        if (border) {
          ctx.fillStyle = '#151829';
        } else {
          const n = hash2d(col, row, 99);
          ctx.fillStyle = n > 0.65 ? '#2f324d' : n > 0.3 ? '#24273d' : '#1d2433';
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  roofTex.repeat.set(3, 3);

  // 5. Masonry / Stone (32x32)
  const stoneTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(Math.floor(x / 3), Math.floor(y / 3), 53);
        ctx.fillStyle = n > 0.68 ? '#4c4b5e' : n > 0.3 ? '#3b3a4a' : '#2a2a38';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  stoneTex.repeat.set(2, 2);

  // 6. Pine Bark (32x32)
  const barkTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const stripe = hash2d(x, Math.floor(y / 4), 107);
        ctx.fillStyle = stripe > 0.65 ? '#3e2d2c' : stripe > 0.3 ? '#2c1f21' : '#1f1519';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  // 7. Solid Conifer Pine Foliage (32x32)
  const foliageTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 211);
        ctx.fillStyle = n > 0.7 ? '#2c4f41' : n > 0.3 ? '#1e3932' : '#132624';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  // 8. Crossed Alpha-Test Conifer Branch Silhouette (32x32 binary alpha cutout)
  const foliageCrossTex = makePixelCanvas(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        const ny = y / (s - 1);
        const halfWidth = Math.floor(2 + ny * 13);
        const tierNotch = y % 7 === 0 ? 3 : 0;
        const span = Math.max(1, halfWidth - tierNotch);
        for (let x = 0; x < s; x++) {
          const dx = Math.abs(x - 15.5);
          const jagged = hash2d(x, y, 409) > 0.78 ? 1.5 : 0;
          if (dx <= span - jagged) {
            if (dx < 1.6) ctx.fillStyle = '#291c1a';
            else if (hash2d(x, y, 503) > 0.68) ctx.fillStyle = '#2d5442';
            else if (hash2d(x, y, 607) > 0.35) ctx.fillStyle = '#1d3b32';
            else ctx.fillStyle = '#122623';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    true
  );
  foliageCrossTex.wrapS = THREE.ClampToEdgeWrapping;
  foliageCrossTex.wrapT = THREE.ClampToEdgeWrapping;

  // 9. Crossed Alpha-Test Forest Fern / Grass Tuft (32x32 binary alpha cutout)
  const fernTuftTex = makePixelCanvas(
    32,
    (ctx, s) => {
      for (let blade = 0; blade < 7; blade++) {
        const bx = 5 + blade * 3.5;
        const lean = (blade - 3) * 1.4;
        const height = 14 + (blade % 3) * 4;
        for (let step = 0; step < height; step++) {
          const t = step / height;
          const px = Math.round(bx + lean * t * t);
          const py = s - 1 - step;
          if (px >= 0 && px < s && py >= 0 && py < s) {
            ctx.fillStyle = t > 0.72 ? '#457552' : t > 0.35 ? '#2a523b' : '#193327';
            ctx.fillRect(px, py, 2, 1);
          }
        }
      }
    },
    true
  );
  fernTuftTex.wrapS = THREE.ClampToEdgeWrapping;
  fernTuftTex.wrapT = THREE.ClampToEdgeWrapping;

  // 10. Town Half-Timber Plaster Wall (32x32)
  const townTex = makePixelCanvas(32, (ctx, s) => {
    ctx.fillStyle = '#736c6e';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 88);
        if (n > 0.78) {
          ctx.fillStyle = '#857d7d';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    ctx.fillStyle = '#332425';
    ctx.fillRect(0, 0, s, 3);
    ctx.fillRect(0, s - 3, s, 3);
    ctx.fillRect(0, 0, 3, s);
    ctx.fillRect(s - 3, 0, 3, s);
    ctx.fillRect(14, 0, 3, s);
  });

  // 11. Pond Water (32x32)
  const waterTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const wave = Math.sin(x * 0.6 + y * 0.35) + hash2d(x, y, 303) * 0.6;
        ctx.fillStyle = wave > 0.85 ? '#263a6b' : wave > 0.1 ? '#17254a' : '#0f1836';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  waterTex.repeat.set(6, 6);

  // 11b. Texturas pixeladas de água batimétrica, leito de lago, vitórias-régias e arbustos
  const lakeWaterTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const wave = Math.sin(x * 0.55 + y * 0.35) + hash2d(x, y, 317) * 0.55;
        ctx.fillStyle = wave > 0.9 ? '#f2fcff' : wave > 0.15 ? '#cceef7' : '#a9d7e8';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  lakeWaterTex.repeat.set(5, 5);

  const lakeBedTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(Math.floor(x / 2), Math.floor(y / 2), 331);
        ctx.fillStyle = n > 0.72 ? '#bdb79c' : n > 0.35 ? '#969682' : '#737a6c';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  lakeBedTex.repeat.set(6, 6);

  const lilyPadTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const dx = x - 15.5;
        const dy = y - 15.5;
        const dist = Math.hypot(dx, dy);
        const vein = Math.abs(Math.sin(Math.atan2(dy, dx) * 6)) > 0.92;
        if (dist > 13) ctx.fillStyle = '#4f8c44';
        else if (vein) ctx.fillStyle = '#5da84e';
        else ctx.fillStyle = hash2d(x, y, 353) > 0.5 ? '#357336' : '#2a5e2d';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const shrubTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 389);
        ctx.fillStyle = n > 0.72 ? '#4d7d47' : n > 0.35 ? '#356139' : '#23452a';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  // 12. Wet Stone & Dark Mirror Canal (32x32)
  const wetStoneTex = makePixelCanvas(32, (ctx, s) => {
    ctx.fillStyle = '#202636';
    ctx.fillRect(0, 0, s, s);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const bx = (col * 8 + (row % 2) * 3) % s;
        const by = row * 8;
        const n = hash2d(col, row, 419);
        ctx.fillStyle = n > 0.6 ? '#46526b' : '#323b4f';
        ctx.fillRect(bx + 1, by + 1, 6, 6);
        ctx.fillStyle = '#68799e';
        ctx.fillRect(bx + 1, by + 1, 4, 1);
      }
    }
  });
  wetStoneTex.repeat.set(4, 4);

  const mirrorWaterTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const glint = hash2d(Math.floor(x / 3), y, 701);
        ctx.fillStyle = glint > 0.86 ? '#2a3d6e' : glint > 0.4 ? '#111c3d' : '#090f24';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  mirrorWaterTex.repeat.set(1, 8);

  // 13. Mushroom & Willow Town Textures (32x32)
  const mushroomStemTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const rib = x % 4 === 0 ? 0.2 : 0;
        const n = hash2d(x, Math.floor(y / 2), 811) - rib;
        ctx.fillStyle = n > 0.65 ? '#e2d7c5' : n > 0.25 ? '#cfc2ab' : '#a89a84';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const makeMushroomCapTex = (base: string, dark: string, spot: string) =>
    makePixelCanvas(32, (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(Math.floor(x / 2), Math.floor(y / 2), 907);
          ctx.fillStyle = n > 0.87 ? spot : n > 0.4 ? base : dark;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  const mushroomCapRedTex = makeMushroomCapTex('#943b4e', '#692536', '#e6d3bd');
  const mushroomCapPurpleTex = makeMushroomCapTex('#5f3e87', '#3f275e', '#b5e8d9');

  const willowRootTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const twist = hash2d((x + Math.floor(y / 3)) % s, Math.floor(y / 4), 1103);
        ctx.fillStyle = twist > 0.66 ? '#4a352a' : twist > 0.3 ? '#36251d' : '#241813';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const willowVineTex = makePixelCanvas(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          if (x % 5 === 2 || hash2d(x, y, 1201) > 0.62) {
            ctx.fillStyle = y % 6 === 0 ? '#40704e' : '#284a36';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    true
  );

  // 14. Brass & Dragonfly Carapace & Stipple-Alpha Veined Wing (32x32)
  const brassTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(Math.floor(x / 2), y, 1301);
        ctx.fillStyle = n > 0.72 ? '#e3b366' : n > 0.3 ? '#c28c42' : '#8a5f26';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const dragonflyBodyTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seg = y % 6 === 0;
        const n = hash2d(x, y, 1409);
        ctx.fillStyle = seg ? '#16453c' : n > 0.65 ? '#3da38e' : '#276b5e';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  // PS1 checkerboard stipple-alpha veined dragonfly wing (zero soft transparency)
  const dragonflyWingTex = makePixelCanvas(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const border = x === 0 || x === s - 1 || y === 0 || y === s - 1;
          const vein = y === 15 || (x % 7 === 0 && y > 4 && y < s - 4) || (y % 8 === 0 && x > 4);
          const stipple = (x + y) % 2 === 0;
          if (border || vein) {
            ctx.fillStyle = '#c2e8ff';
            ctx.fillRect(x, y, 1, 1);
          } else if (stipple) {
            ctx.fillStyle = '#7db5e8';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    true
  );

  // 15. Night Monster Pixel Textures (32x32)
  const mossStatueTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 1501);
        ctx.fillStyle = n > 0.72 ? '#4d6b4e' : n > 0.35 ? '#35473b' : '#242e28';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const dewTrackerTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, Math.floor(y / 2), 1601);
        ctx.fillStyle = n > 0.7 ? '#33616e' : n > 0.3 ? '#1e3c47' : '#12262e';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const thornRunnerTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 1701);
        ctx.fillStyle = n > 0.72 ? '#592934' : n > 0.35 ? '#3b1c24' : '#210f14';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const magpieFairyTex = makePixelCanvas(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 1801);
        ctx.fillStyle = n > 0.7 ? '#3b2b59' : n > 0.3 ? '#221836' : '#130d21';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  // 16. Soft radial contact shadow disc (PS1 drop-shadow disc)
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 32;
  shadowCanvas.height = 32;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(16, 16, 2, 16, 16, 15);
  grad.addColorStop(0, 'rgba(4, 6, 14, 0.75)');
  grad.addColorStop(1, 'rgba(4, 6, 14, 0.0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 32, 32);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  const makeMat = (
    params: THREE.MeshLambertMaterialParameters,
    ps1Opts?: Ps1ShaderOptions
  ): THREE.MeshLambertMaterial => {
    const m = applyPs1Shader(new THREE.MeshLambertMaterial(params), uniforms, ps1Opts);
    extraMaterials.push(m);
    return m;
  };

  const terrainMat = makeMat(
    { color: 0xffffff, map: mossTex },
    { affineScale: 0.75, seasonRole: 'ground' }
  );
  const roadMat = makeMat(
    {
      color: 0xffffff,
      map: cobbleTex,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    },
    { seasonRole: 'road' }
  );
  const cabinWallMat = makeMat({ color: 0xffffff, map: woodTex });
  const cabinFloorMat = makeMat({ color: 0xd8c2b2, map: woodTex });
  const roofMat = makeMat({ color: 0xffffff, map: roofTex }, { seasonRole: 'roof' });
  const stoneMat = makeMat({ color: 0xffffff, map: stoneTex });
  const barkMat = makeMat({ color: 0xffffff, map: barkTex });
  const foliageMat = makeMat({ color: 0xffffff, map: foliageTex }, { seasonRole: 'foliage' });
  const foliageCrossMat = makeMat(
    {
      color: 0xffffff,
      map: foliageCrossTex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    },
    { seasonRole: 'foliage' }
  );
  const fernTuftMat = makeMat(
    {
      color: 0xffffff,
      map: fernTuftTex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    },
    { seasonRole: 'shrub' }
  );
  const townWallMat = makeMat({ color: 0xffffff, map: townTex });
  const brassMat = makeMat({ color: 0xffffff, map: brassTex });
  const warmWindowMat = makeMat({
    color: 0xffb869,
    emissive: 0xff8b2e,
    emissiveIntensity: 1.35,
  });
  const waterMat = makeMat({ color: 0xffffff, map: waterTex }, { seasonRole: 'water' });
  const lakeWaterMat = makeMat(
    {
      color: 0xffffff,
      map: lakeWaterTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    },
    { isLakeWater: true, affineScale: 0.65, seasonRole: 'water' }
  );
  const lakeBedMat = makeMat({ color: 0xffffff, map: lakeBedTex, vertexColors: true });
  const lilyPadMat = makeMat(
    { color: 0xffffff, map: lilyPadTex, side: THREE.DoubleSide },
    { seasonRole: 'shrub' }
  );
  const aquaticFlowerMat = makeMat(
    {
      color: 0xffffff,
      emissive: 0x332040,
      emissiveIntensity: 0.22,
      vertexColors: true,
      side: THREE.DoubleSide,
    },
    { windSwayAmp: 0.025, windSwaySpeed: 1.45, seasonRole: 'flower' }
  );
  const flowerMeadowMat = makeMat(
    {
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
    },
    { windSwayAmp: 0.048, windSwaySpeed: 2.05, seasonRole: 'flower' }
  );
  const flowerForestMat = makeMat(
    {
      color: 0xffffff,
      emissive: 0x38d8c8,
      emissiveIntensity: 0.38,
      vertexColors: true,
      side: THREE.DoubleSide,
    },
    { windSwayAmp: 0.042, windSwaySpeed: 1.55, glowPulseAmp: 0.32, seasonRole: 'flower' }
  );
  const shrubMat = makeMat(
    { color: 0xffffff, map: shrubTex },
    { windSwayAmp: 0.024, windSwaySpeed: 1.35, seasonRole: 'shrub' }
  );
  const berryMat = makeMat(
    { color: 0xffffff, emissive: 0x240f19, emissiveIntensity: 0.25 },
    { windSwayAmp: 0.024, windSwaySpeed: 1.35 }
  );
  const treeFruitMat = makeMat(
    { color: 0xffffff, emissive: 0x261409, emissiveIntensity: 0.22 },
    { windSwayAmp: 0.018, windSwaySpeed: 1.4 }
  );
  const wetStoneMat = makeMat({ color: 0xffffff, map: wetStoneTex }, { seasonRole: 'road' });
  const darkMirrorWaterMat = makeMat(
    {
      color: 0xffffff,
      map: mirrorWaterTex,
      emissive: 0x0b1530,
      emissiveIntensity: 0.45,
    },
    { seasonRole: 'water' }
  );
  const mushroomStemMat = makeMat({ color: 0xffffff, map: mushroomStemTex });
  const mushroomCapRedMat = makeMat(
    { color: 0xffffff, map: mushroomCapRedTex },
    { seasonRole: 'roof' }
  );
  const mushroomCapPurpleMat = makeMat(
    { color: 0xffffff, map: mushroomCapPurpleTex },
    { seasonRole: 'roof' }
  );
  const willowRootMat = makeMat({ color: 0xffffff, map: willowRootTex });
  const willowVineMat = makeMat(
    {
      color: 0xffffff,
      map: willowVineTex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    },
    { seasonRole: 'foliage' }
  );
  const dragonflyBodyMat = makeMat({ color: 0xffffff, map: dragonflyBodyTex });
  const dragonflyWingMat = makeMat({
    color: 0xffffff,
    map: dragonflyWingTex,
    emissive: 0x2d4078,
    emissiveIntensity: 0.35,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const mushroomGlowMat = makeMat({
    color: 0x9b6eff,
    emissive: 0x6f3fff,
    emissiveIntensity: 1.15,
  });
  const mossStatueMat = makeMat({ color: 0xffffff, map: mossStatueTex });
  const dewTrackerMat = makeMat({ color: 0xffffff, map: dewTrackerTex });
  const thornRunnerMat = makeMat({ color: 0xffffff, map: thornRunnerTex });
  const magpieFairyMat = makeMat({ color: 0xffffff, map: magpieFairyTex });
  const paleSkinMat = makeMat({ color: 0xc9c3b8, emissive: 0x1e1d1c, emissiveIntensity: 0.28 });
  const darkShadowMat = makeMat({ color: 0x05060a });
  const gnomeHatMat = makeMat({ color: 0x1e2030 });
  const drownedSkinMat = makeMat({ color: 0x8ea6bd, emissive: 0x1c2b3d, emissiveIntensity: 0.35 });
  const sporeBodyMat = makeMat({ color: 0x472838, map: mushroomCapPurpleTex });

  const shadowDiscMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.5,
  });
  extraMaterials.push(shadowDiscMat);

  const textures = [
    mossTex,
    cobbleTex,
    woodTex,
    roofTex,
    stoneTex,
    barkTex,
    foliageTex,
    foliageCrossTex,
    fernTuftTex,
    townTex,
    waterTex,
    lakeWaterTex,
    lakeBedTex,
    lilyPadTex,
    shrubTex,
    wetStoneTex,
    mirrorWaterTex,
    mushroomStemTex,
    mushroomCapRedTex,
    mushroomCapPurpleTex,
    willowRootTex,
    willowVineTex,
    brassTex,
    dragonflyBodyTex,
    dragonflyWingTex,
    mossStatueTex,
    dewTrackerTex,
    thornRunnerTex,
    magpieFairyTex,
    shadowTex,
  ];

  return {
    uniforms,
    terrainMat,
    roadMat,
    cabinWallMat,
    cabinFloorMat,
    roofMat,
    stoneMat,
    barkMat,
    foliageMat,
    foliageCrossMat,
    fernTuftMat,
    townWallMat,
    brassMat,
    warmWindowMat,
    waterMat,
    lakeWaterMat,
    lakeBedMat,
    lilyPadMat,
    aquaticFlowerMat,
    flowerMeadowMat,
    flowerForestMat,
    shrubMat,
    berryMat,
    treeFruitMat,
    wetStoneMat,
    darkMirrorWaterMat,
    mushroomStemMat,
    mushroomCapRedMat,
    mushroomCapPurpleMat,
    willowRootMat,
    willowVineMat,
    dragonflyBodyMat,
    dragonflyWingMat,
    mushroomGlowMat,
    mossStatueMat,
    dewTrackerMat,
    thornRunnerMat,
    magpieFairyMat,
    paleSkinMat,
    darkShadowMat,
    gnomeHatMat,
    drownedSkinMat,
    sporeBodyMat,
    shadowDiscMat,
    textures,
    makeMat,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      extraMaterials.forEach((m) => m.dispose());
    },
  };
}
