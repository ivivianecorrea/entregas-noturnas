import * as THREE from 'three';

export interface UnifiedParcelBoxDeps {
  makeMaterial: (
    params: THREE.MeshLambertMaterialParameters,
    affineScale?: number
  ) => THREE.MeshLambertMaterial;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  scale?: number;
}

export interface UnifiedParcelBoxRig {
  group: THREE.Group;
  crateMat: THREE.MeshLambertMaterial;
  crateTex: THREE.CanvasTexture;
  updateLabel: (townName: string, potionName: string, reinforced?: boolean) => void;
}

/**
 * Generates the crisp 32x32 nearest-neighbor wooden plank pixel texture used by the
 * packed parcel box ("Caixa Embalada") in viewmodel, packing bench, dragonfly, and towns.
 */
export function createParcelCratePixelTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.CanvasTexture {
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const plank = y % 8 === 0 || x === 0 || x === size - 1;
      ctx.fillStyle = plank ? '#6e4728' : (x + y) % 5 === 0 ? '#bd8750' : '#9c6b3b';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return trackTex(tex);
}

/**
 * Builds the standardized "Caixa Embalada" 3D model so the packing bench, player hand,
 * dragonfly saddle, dropped parcel, and town delivery desk look 100% identical.
 */
export function createUnifiedParcelBox(deps: UnifiedParcelBoxDeps): UnifiedParcelBoxRig {
  const { makeMaterial, trackGeo, trackTex, scale = 1 } = deps;

  const group = new THREE.Group();
  if (scale !== 1) {
    group.scale.setScalar(scale);
  }

  const crateTex = createParcelCratePixelTexture(trackTex);
  const crateMat = makeMaterial({ color: 0xffffff, map: crateTex });
  const crateMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.16, 0.22)),
    crateMat
  );
  group.add(crateMesh);

  const strawMat = makeMaterial({ color: 0xe3c26b });
  const strawRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.228, 0.025, 0.228)),
    strawMat
  );
  strawRim.position.y = 0.045;
  group.add(strawRim);

  const twineMat = makeMaterial({ color: 0x5c3e26 });
  const twineX = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.232, 0.168, 0.028)),
    twineMat
  );
  const twineZ = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.028, 0.168, 0.232)),
    twineMat
  );
  group.add(twineX, twineZ);

  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 96;
  labelCanvas.height = 64;
  const labelCtx = labelCanvas.getContext('2d')!;
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.minFilter = THREE.NearestFilter;
  labelTex.magFilter = THREE.NearestFilter;
  labelTex.generateMipmaps = false;
  labelTex.colorSpace = THREE.SRGBColorSpace;
  trackTex(labelTex);

  const parcelLabelMat = makeMaterial(
    {
      map: labelTex,
      emissive: 0x614e35,
      emissiveMap: labelTex,
      emissiveIntensity: 0.58,
    },
    0.35
  );
  const labelTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.15, 0.012, 0.11)),
    parcelLabelMat
  );
  labelTop.position.set(0, 0.086, 0.01);
  const labelFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.012)),
    parcelLabelMat
  );
  labelFront.position.set(0, 0.005, 0.116);
  group.add(labelTop, labelFront);

  const waxMat = makeMaterial({
    color: 0xc92c3e,
    emissive: 0x7a1220,
    emissiveIntensity: 0.55,
  });
  const waxSeal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.016, 6)),
    waxMat
  );
  waxSeal.position.set(0.045, 0.092, -0.045);
  group.add(waxSeal);

  const updateLabel = (townName: string, potionName: string, reinforced = false) => {
    labelCtx.fillStyle = reinforced ? '#d8e3eb' : '#eddab6';
    labelCtx.fillRect(0, 0, 96, 64);
    labelCtx.strokeStyle = reinforced ? '#2a587a' : '#7a3525';
    labelCtx.lineWidth = 3;
    labelCtx.strokeRect(2, 2, 92, 60);
    labelCtx.fillStyle = reinforced ? '#1c405c' : '#631d14';
    labelCtx.font = 'bold 9px monospace';
    labelCtx.fillText(reinforced ? 'CAIXA REFORC.' : 'CAIXA EMBAL.', 7, 15);
    labelCtx.fillStyle = '#24180f';
    labelCtx.font = 'bold 8px monospace';
    labelCtx.fillText(townName.slice(0, 14), 7, 32);
    labelCtx.fillStyle = '#385c3d';
    labelCtx.fillText(potionName.slice(0, 14), 7, 48);
    labelTex.needsUpdate = true;
  };
  updateLabel('CLARABOIA', 'ELIXIR', false);

  return {
    group,
    crateMat,
    crateTex,
    updateLabel,
  };
}
