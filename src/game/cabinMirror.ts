import * as THREE from 'three';
import type { Ps1MaterialSet } from './ps1Materials';

// Seated flush against the front-left cabin wall between the bed (-1.75) and left door jamb (-0.80), facing inward (-Z)
export const CABIN_MIRROR_LOCAL = {
  x: -1.28,
  y: 0.2,
  z: 3.04,
  rotY: Math.PI,
} as const;

export const CABIN_MIRROR_COLLIDER = {
  minX: -1.72,
  maxX: -0.84,
  minZ: 2.86,
  maxZ: 3.30,
  maxY: 2.38,
} as const;

export const CABIN_MIRROR_GLASS_BOUNDS = {
  width: 0.72,
  height: 2.02,
  centerY: 1.14,
  localZ: 0.036,
} as const;

export const MIRROR_INSPECT_AVATAR_DIST = 1.84;
export const MIRROR_INSPECT_CAM_DIST = 1.42;
// Matches PROTAGONIST_EYE_HEIGHT & PLAYER_EYE_HEIGHT (1.08m) for strictly horizontal eye-to-eye reflection framing
export const MIRROR_INSPECT_EYE_HEIGHT = 1.08;
export const MIRROR_INSPECT_LOOK_Y = 1.08;
export const MIRROR_INSPECT_FOV = 54;

export interface MirrorReflectionWorkspace {
  mirrorWorldPos: THREE.Vector3;
  cameraWorldPos: THREE.Vector3;
  rotationMatrix: THREE.Matrix4;
  normal: THREE.Vector3;
  view: THREE.Vector3;
  lookAtPosition: THREE.Vector3;
  target: THREE.Vector3;
  clipPlane: THREE.Plane;
  q: THREE.Vector4;
  clipVector: THREE.Vector4;
  virtualCamera: THREE.PerspectiveCamera;
  textureMatrix: THREE.Matrix4;
}

export function createMirrorReflectionWorkspace(): MirrorReflectionWorkspace {
  return {
    mirrorWorldPos: new THREE.Vector3(),
    cameraWorldPos: new THREE.Vector3(),
    rotationMatrix: new THREE.Matrix4(),
    normal: new THREE.Vector3(),
    view: new THREE.Vector3(),
    lookAtPosition: new THREE.Vector3(),
    target: new THREE.Vector3(),
    clipPlane: new THREE.Plane(),
    q: new THREE.Vector4(),
    clipVector: new THREE.Vector4(),
    virtualCamera: new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 65),
    textureMatrix: new THREE.Matrix4(),
  };
}

/**
 * Updates `ws.virtualCamera` and `ws.textureMatrix` for a planar mirror whose
 * reflective front face sits at `mirrorPlaneObj` facing local `+Z`.
 * Returns `false` if the viewer is behind the mirror plane.
 */
export function updateMirrorReflectionCamera(
  ws: MirrorReflectionWorkspace,
  mirrorPlaneObj: THREE.Object3D,
  mainCamera: THREE.PerspectiveCamera
): boolean {
  mirrorPlaneObj.updateWorldMatrix(true, false);
  mainCamera.updateMatrixWorld(true);

  ws.mirrorWorldPos.setFromMatrixPosition(mirrorPlaneObj.matrixWorld);
  ws.cameraWorldPos.setFromMatrixPosition(mainCamera.matrixWorld);

  ws.rotationMatrix.extractRotation(mirrorPlaneObj.matrixWorld);
  ws.normal.set(0, 0, 1).applyMatrix4(ws.rotationMatrix).normalize();

  ws.view.subVectors(ws.mirrorWorldPos, ws.cameraWorldPos);
  // Viewer is behind the reflective face -> skip rendering
  if (ws.view.dot(ws.normal) > 0.0005) {
    return false;
  }

  ws.view.reflect(ws.normal).negate();
  ws.view.add(ws.mirrorWorldPos);

  ws.rotationMatrix.extractRotation(mainCamera.matrixWorld);
  ws.lookAtPosition.set(0, 0, -1).applyMatrix4(ws.rotationMatrix).add(ws.cameraWorldPos);

  ws.target.subVectors(ws.mirrorWorldPos, ws.lookAtPosition);
  ws.target.reflect(ws.normal).negate();
  ws.target.add(ws.mirrorWorldPos);

  const vc = ws.virtualCamera;
  vc.fov = mainCamera.fov;
  vc.aspect = mainCamera.aspect;
  vc.near = mainCamera.near;
  vc.far = Math.min(mainCamera.far, 48);
  vc.position.copy(ws.view);
  vc.up.set(0, 1, 0).applyMatrix4(ws.rotationMatrix).reflect(ws.normal).normalize();
  vc.lookAt(ws.target);
  vc.updateMatrixWorld(true);
  vc.updateProjectionMatrix();

  // Texture matrix maps world-space points on the mirror quad to [0, 1] UV in virtualCamera
  ws.textureMatrix.set(
    0.5, 0.0, 0.0, 0.5,
    0.0, 0.5, 0.0, 0.5,
    0.0, 0.0, 0.5, 0.5,
    0.0, 0.0, 0.0, 1.0
  );
  ws.textureMatrix.multiply(vc.projectionMatrix);
  ws.textureMatrix.multiply(vc.matrixWorldInverse);

  // Oblique near-plane clipping so cabin walls behind the mirror never occlude virtualCamera
  ws.clipPlane.setFromNormalAndCoplanarPoint(ws.normal, ws.mirrorWorldPos);
  ws.clipPlane.applyMatrix4(vc.matrixWorldInverse);

  const clipPlane = ws.clipVector.set(
    ws.clipPlane.normal.x,
    ws.clipPlane.normal.y,
    ws.clipPlane.normal.z,
    ws.clipPlane.constant
  );

  const proj = vc.projectionMatrix;
  const q = ws.q;
  q.x = (Math.sign(clipPlane.x) + proj.elements[8]) / proj.elements[0];
  q.y = (Math.sign(clipPlane.y) + proj.elements[9]) / proj.elements[5];
  q.z = -1.0;
  q.w = (1.0 + proj.elements[10]) / proj.elements[14];

  clipPlane.multiplyScalar(2.0 / clipPlane.dot(q));
  proj.elements[2] = clipPlane.x;
  proj.elements[6] = clipPlane.y;
  proj.elements[10] = clipPlane.z + 1.0 - 0.0025;
  proj.elements[14] = clipPlane.w;

  return true;
}

export interface CabinMirrorBuildResult {
  group: THREE.Group;
  glassMesh: THREE.Mesh;
  mirrorPlaneObj: THREE.Object3D;
  reflectionUniforms: {
    tReflection: { value: THREE.Texture | null };
    uTextureMatrix: { value: THREE.Matrix4 };
    uHasReflection: { value: number };
    uFogColor: { value: THREE.Color };
    uTime: { value: number };
  };
  getInspectWorldPoses: (
    baseY: number,
    outAvatarPos: THREE.Vector3,
    outCamPos: THREE.Vector3,
    outLookTarget: THREE.Vector3
  ) => void;
  dispose: () => void;
}

export function buildCabinMirror(
  mats: Ps1MaterialSet,
  hitProxyMat: THREE.Material,
  tagInteractable: (obj: THREE.Object3D, id: string) => void
): CabinMirrorBuildResult {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const group = new THREE.Group();
  group.name = 'cabin_full_mirror';
  group.position.set(CABIN_MIRROR_LOCAL.x, CABIN_MIRROR_LOCAL.y, CABIN_MIRROR_LOCAL.z);
  group.rotation.y = CABIN_MIRROR_LOCAL.rotY;

  // 1. Rustic PS1 Cheval Standing Frame (Oak wood, splayed feet, brass corner pins, small mushroom crest)
  const frameWoodMat = mats.makeMat(
    { color: 0x6b472b, map: mats.cabinWallMat.map, emissive: 0x1a0e06, emissiveIntensity: 0.25 },
    { affineScale: 0.55 }
  );
  const darkTrimMat = mats.makeMat({ color: 0x3b2618 });
  const backingMat = mats.makeMat({ color: 0x2a1c14 });

  const glassW = CABIN_MIRROR_GLASS_BOUNDS.width;
  const glassH = CABIN_MIRROR_GLASS_BOUNDS.height;
  const glassCenterY = CABIN_MIRROR_GLASS_BOUNDS.centerY;
  const glassZ = CABIN_MIRROR_GLASS_BOUNDS.localZ;

  // Splayed wooden feet resting flush at y = 0 (total width 0.88m fits cleanly between bed and doorway)
  for (const sx of [-1, 1]) {
    const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.10, 0.08, 0.32)), darkTrimMat);
    foot.position.set(sx * 0.39, 0.04, 0.0);
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.16, 0.095)), frameWoodMat);
    post.position.set(sx * 0.39, 1.12, 0.0);
    const pin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.052, 0.052, 0.052)), mats.brassMat);
    pin.position.set(sx * 0.39, 2.22, 0.0);
    group.add(foot, post, pin);
  }

  // Bottom & top crossbars framing the glass (crest peaks at 2.34m)
  const bottomRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.09, 0.09)), frameWoodMat);
  bottomRail.position.set(0, 0.115, 0.0);
  const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.11, 0.105)), frameWoodMat);
  topRail.position.set(0, 2.20, 0.0);
  const crownArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.60, 0.065, 0.095)), darkTrimMat);
  crownArch.position.set(0, 2.275, 0.0);

  // Subtle brass mushroom crest ornament centered on top frame
  const crestCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.075, 0.045, 6)),
    mats.brassMat
  );
  crestCap.position.set(0, 2.325, 0.02);
  const crestStem = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.026, 0.036, 0.026)),
    mats.brassMat
  );
  crestStem.position.set(0, 2.30, 0.02);

  // Solid wooden backing panel behind the glass
  const backPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(glassW + 0.06, glassH + 0.06, 0.035)),
    backingMat
  );
  backPanel.position.set(0, glassCenterY, glassZ - 0.025);

  group.add(bottomRail, topRail, crownArch, crestCap, crestStem, backPanel);

  // 2. Mirror Plane Anchor + Live Planar Reflection Glass Shader
  const mirrorPlaneObj = new THREE.Object3D();
  mirrorPlaneObj.position.set(0, glassCenterY, glassZ);
  group.add(mirrorPlaneObj);

  const reflectionUniforms = {
    tReflection: { value: null as THREE.Texture | null },
    uTextureMatrix: { value: new THREE.Matrix4() },
    uHasReflection: { value: 0.0 },
    uFogColor: { value: new THREE.Color(0x28211b) },
    uTime: { value: 0.0 },
  };

  const mirrorShaderMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: reflectionUniforms,
      vertexShader: `
        uniform mat4 uTextureMatrix;
        varying vec4 vMirrorCoord;
        varying vec2 vGlassUv;

        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vMirrorCoord = uTextureMatrix * worldPosition;
          vGlassUv = uv;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D tReflection;
        uniform float uHasReflection;
        uniform vec3 uFogColor;
        uniform float uTime;
        varying vec4 vMirrorCoord;
        varying vec2 vGlassUv;

        void main() {
          // Subtle rustic silvered mirror gradient when inactive or viewed from behind
          float edgeX = min(vGlassUv.x, 1.0 - vGlassUv.x);
          float edgeY = min(vGlassUv.y, 1.0 - vGlassUv.y);
          float bevel = smoothstep(0.0, 0.045, min(edgeX, edgeY));
          float diagStreak = 0.055 * smoothstep(0.18, 0.0, abs((vGlassUv.x * 0.7 + vGlassUv.y * 0.45) - 0.56));
          vec3 baseTint = mix(vec3(0.08, 0.10, 0.11), vec3(0.16, 0.19, 0.21) + diagStreak, bevel);

          if (uHasReflection > 0.5 && vMirrorCoord.w > 0.0001) {
            vec2 projUv = vMirrorCoord.xy / vMirrorCoord.w;
            if (projUv.x >= 0.0 && projUv.x <= 1.0 && projUv.y >= 0.0 && projUv.y <= 1.0) {
              vec3 refl = texture2D(tReflection, projUv).rgb;
              // Crisp silvered glass response preserving true colors + gentle bevel darkening
              vec3 glassColor = refl * mix(0.68, 0.96, bevel) + vec3(0.015, 0.02, 0.024) + diagStreak * 0.35;
              gl_FragColor = vec4(glassColor, 1.0);
              return;
            }
          }

          gl_FragColor = vec4(mix(uFogColor * 0.28, baseTint, 0.8), 1.0);
        }
      `,
      side: THREE.FrontSide,
    })
  );

  const glassMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(glassW, glassH)),
    mirrorShaderMat
  );
  glassMesh.position.set(0, glassCenterY, glassZ);
  group.add(glassMesh);

  // 3. Invisible Hit Proxy for Center Raycast
  const hitProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.88, 2.30, 0.32)),
    hitProxyMat
  );
  hitProxy.position.set(0, 1.15, 0.02);
  group.add(hitProxy);

  tagInteractable(group, 'cabin_mirror');

  const getInspectWorldPoses = (
    baseY: number,
    outAvatarPos: THREE.Vector3,
    outCamPos: THREE.Vector3,
    outLookTarget: THREE.Vector3
  ) => {
    const floorY = baseY + 0.2;
    const sinR = Math.sin(CABIN_MIRROR_LOCAL.rotY);
    const cosR = Math.cos(CABIN_MIRROR_LOCAL.rotY);
    // Front normal (+Z rotated by rotY)
    const fwdX = sinR;
    const fwdZ = cosR;

    const mx = CABIN_MIRROR_LOCAL.x + fwdX * glassZ;
    const mz = CABIN_MIRROR_LOCAL.z + fwdZ * glassZ;

    outAvatarPos.set(
      mx + fwdX * MIRROR_INSPECT_AVATAR_DIST,
      floorY,
      mz + fwdZ * MIRROR_INSPECT_AVATAR_DIST
    );
    // Centered on the mirror normal at exact chibi eye level (1.08m) for level eye-to-eye reflection framing
    outCamPos.set(
      mx + fwdX * MIRROR_INSPECT_CAM_DIST,
      floorY + MIRROR_INSPECT_EYE_HEIGHT,
      mz + fwdZ * MIRROR_INSPECT_CAM_DIST
    );
    outLookTarget.set(mx, floorY + MIRROR_INSPECT_LOOK_Y, mz);
  };

  return {
    group,
    glassMesh,
    mirrorPlaneObj,
    reflectionUniforms,
    getInspectWorldPoses,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
