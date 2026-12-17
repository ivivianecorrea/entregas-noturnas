import * as THREE from 'three';
import { mergeStaticGroupMeshes } from './geometryMerge';
import {
  BESTIARY_ENTRY_BY_ID,
  SHOPKEEPER_BESTIARY_ID_BY_SHOP,
  TOWN_BESTIARY_ID_BY_TOWN,
  type ResidentBestiaryEntryId,
  type TownBestiaryEntryId,
} from './bestiary';
import {
  getShopSignLines,
  getTownAlleySignLines,
  getTownEntranceSignLines,
  type GameLanguage,
} from './i18n';
import { groundHeightAt } from './physics';
import type { Ps1MaterialSet } from './ps1Materials';
import { SHORTCUT_TRAIL_POINTS } from './routes';
import { SHOP_CATALOG, TOWN_METADATA } from './townCatalog';
import {
  getDeliveryHouseLayout,
  getNeighborhoodHousePlaqueTransform,
  HOUSE_NUMBER_PLAQUE_SIZE,
  MIRROR_BRIDGE_Z_CENTERS,
  NEIGHBORHOOD_HOUSE_DOORS,
  SHOP_INTERIOR_LAYOUTS,
  SHOPS_BY_TOWN,
  TOWN_BLOCK_SLOTS,
  TOWN_CENTER_BY_ID,
  TOWN_DELIVERY_SPOTS,
  TOWN_HALF_EXTENT,
  type DeliveryHouseInteriorLayout,
  type ShopInteriorLayout,
  type TownBlockSlot,
  type TownDeliverySpot,
} from './townLayout';
import type { DeliveryOrder, InteractableInfo, ShopId, TownId } from './types';
import {
  buildVillagerModel,
  createVillagerAppearanceProfile,
  createVillagerAssetPool,
  updateVillagerRigPose,
  type VillagerRig,
} from './villagerBuilder';

export type VillagerRoutineState =
  | 'inside_house'
  | 'exiting'
  | 'walking_street'
  | 'plaza_pause'
  | 'returning_home'
  | 'entering';

export interface TownResidentVisual {
  id: ResidentBestiaryEntryId | string;
  townId: TownId;
  name: string;
  role: 'shopkeeper' | 'recipient' | 'townsfolk';
  recipientIndex?: number;
  spotId?: string;
  houseNumber?: number;
  pinnedInside?: boolean;
  routineState: VillagerRoutineState;
  stateTimer: number;
  currentX: number;
  currentZ: number;
  doorX: number;
  doorZ: number;
  sidewalkX: number;
  sidewalkZ: number;
  waypoints: Array<{ x: number; z: number }>;
  waypointIndex: number;
  speed: number;
  group: THREE.Group;
  rig?: VillagerRig;
  baseY: number;
  phase: number;
  homeX: number;
  homeZ: number;
  homeRotY: number;
}

export interface TownPhotoLandmark {
  id: TownBestiaryEntryId;
  townId: TownId;
  label: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export const TOWN_SIGNPOST_LAYOUT = {
  entrance: {
    // Lowered from 2.05m to 1.44m so the entrance sign matches player eye/chest proportion.
    boardCenterY: 1.44,
    boardWidth: 2.25,
    boardHeight: 1.08,
    boardDepth: 0.12,
    // Post sits strictly behind the backing board (maxZ = -0.06 <= -boardDepth/2), never covering text.
    postWidth: 0.18,
    postHeight: 1.72,
    postDepth: 0.16,
    postCenterY: 0.86,
    postCenterZ: -0.14,
    // Text plane sits +8mm proud of the front wood face (0.068 > 0.060).
    textOffsetZ: 0.068,
    textWidth: 2.12,
    textHeight: 0.98,
    proxyCenterY: 1.1,
    proxyHeight: 2.0,
    landmarkOffsetY: 1.44,
  },
  alley: {
    // Lowered from 1.72m to 1.26m for comfortable plaza reading height.
    boardCenterY: 1.26,
    boardWidth: 1.75,
    boardHeight: 0.88,
    boardDepth: 0.10,
    // Post sits strictly behind the backing board (maxZ = -0.05 <= -boardDepth/2), never covering text.
    postWidth: 0.15,
    postHeight: 1.48,
    postDepth: 0.15,
    postCenterY: 0.74,
    postCenterZ: -0.125,
    // Text plane sits +8mm proud of the front wood face (0.058 > 0.050).
    textOffsetZ: 0.058,
    textWidth: 1.64,
    textHeight: 0.78,
    proxyCenterY: 0.98,
    proxyHeight: 1.8,
  },
} as const;

export interface TownAnimatedRefs {
  townGroups: Map<TownId, THREE.Group>;
  deliveryVisuals: Map<string, { beacon: THREE.Mesh; parcel: THREE.Object3D }>;
  npcGroups: Array<{ group: THREE.Group; baseY: number; phase: number }>;
  townResidents: TownResidentVisual[];
  townPhotoLandmarks: TownPhotoLandmark[];
  shortcutMarkersGroup: THREE.Group;
  syncTownSignsLanguage: (lang: GameLanguage) => void;
}

export function syncTownRecipientsForDay(
  townResidents: ReadonlyArray<TownResidentVisual>,
  _day: number
) {
  // Delivery recipients default to resting inside their numbered houses until order sync updates them.
  for (const res of townResidents) {
    if (res.role !== 'recipient') continue;
    res.currentX = res.homeX;
    res.currentZ = res.homeZ;
    res.routineState = 'inside_house';
    res.group.visible = true;
    res.group.position.x = res.homeX;
    res.group.position.z = res.homeZ;
    res.group.rotation.y = res.homeRotY;
  }
}

export function syncTownVillagerOrders(
  townResidents: ReadonlyArray<TownResidentVisual>,
  deliveries: ReadonlyArray<DeliveryOrder>
): void {
  for (const res of townResidents) {
    if (res.role !== 'recipient') continue;
    const defaultSpotId = TOWN_DELIVERY_SPOTS[res.townId][0]?.spotId;
    const hasPendingOrder = deliveries.some(
      (d) =>
        !d.delivered &&
        d.townId === res.townId &&
        (d.houseId ?? defaultSpotId) === res.spotId
    );
    res.pinnedInside = hasPendingOrder;
    if (hasPendingOrder) {
      res.routineState = 'inside_house';
      res.currentX = res.homeX;
      res.currentZ = res.homeZ;
      res.group.visible = true;
      res.group.position.x = res.homeX;
      res.group.position.z = res.homeZ;
      res.group.rotation.y = res.homeRotY;
    }
  }
}

function moveTowardPoint(
  res: TownResidentVisual,
  tx: number,
  tz: number,
  maxDist: number
): boolean {
  const dx = tx - res.currentX;
  const dz = tz - res.currentZ;
  const dist = Math.hypot(dx, dz);
  if (dist <= Math.max(0.08, maxDist)) {
    res.currentX = tx;
    res.currentZ = tz;
    return true;
  }
  const inv = maxDist / dist;
  res.currentX += dx * inv;
  res.currentZ += dz * inv;
  res.group.rotation.y = Math.atan2(dx, dz);
  return false;
}

export function updateTownVillagerRoutines(
  townResidents: ReadonlyArray<TownResidentVisual>,
  dt: number,
  elapsed: number,
  playerX?: number,
  playerZ?: number
): void {
  const clampedDt = Math.max(0, Math.min(0.1, dt));
  const nearTownDistSq = 78 * 78;
  for (const res of townResidents) {
    // Distance gate so far-away city villagers stay cheap, while still advancing logical timer
    const center = TOWN_CENTER_BY_ID[res.townId];
    const nearTown =
      playerX === undefined ||
      playerZ === undefined ||
      ((playerX - center.x) * (playerX - center.x) +
        (playerZ - center.z) * (playerZ - center.z) <=
        nearTownDistSq);
    const localPlayerX = playerX !== undefined ? playerX - center.x : undefined;
    const localPlayerZ = playerZ !== undefined ? playerZ - center.z : undefined;

    if (res.role === 'shopkeeper') {
      if (nearTown && res.rig) {
        res.group.position.set(res.homeX, res.baseY, res.homeZ);
        res.group.rotation.y = res.homeRotY;
        updateVillagerRigPose(res.rig, {
          dt: clampedDt,
          elapsed,
          phase: res.phase,
          moving: false,
          npcX: res.homeX,
          npcZ: res.homeZ,
          npcYaw: res.homeRotY,
          playerX: localPlayerX,
          playerZ: localPlayerZ,
        });
      }
      continue;
    }

    // Pinned delivery recipients ALWAYS stay inside their numbered house waiting for delivery
    if (res.role === 'recipient' && res.pinnedInside !== false) {
      res.routineState = 'inside_house';
      res.currentX = res.homeX;
      res.currentZ = res.homeZ;
      res.group.visible = true;
      if (nearTown) {
        res.group.position.set(res.homeX, res.baseY, res.homeZ);
        res.group.rotation.y = res.homeRotY;
        if (res.rig) {
          updateVillagerRigPose(res.rig, {
            dt: clampedDt,
            elapsed,
            phase: res.phase,
            moving: false,
            npcX: res.homeX,
            npcZ: res.homeZ,
            npcYaw: res.homeRotY,
            playerX: localPlayerX,
            playerZ: localPlayerZ,
          });
        }
      }
      continue;
    }

    if (res.routineState === 'inside_house') {
      res.group.visible = res.role === 'recipient';
      res.currentX = res.homeX;
      res.currentZ = res.homeZ;
      if (nearTown) {
        res.group.position.set(res.homeX, res.baseY, res.homeZ);
        res.group.rotation.y = res.homeRotY;
        if (res.rig && res.group.visible) {
          updateVillagerRigPose(res.rig, {
            dt: clampedDt,
            elapsed,
            phase: res.phase,
            moving: false,
            npcX: res.homeX,
            npcZ: res.homeZ,
            npcYaw: res.homeRotY,
            playerX: localPlayerX,
            playerZ: localPlayerZ,
          });
        }
      }
      res.stateTimer -= clampedDt;
      if (res.stateTimer <= 0) {
        res.routineState = 'exiting';
        res.group.visible = true;
      }
      continue;
    }

    if (res.routineState === 'exiting') {
      res.group.visible = true;
      const reachedDoor =
        Math.hypot(res.currentX - res.doorX, res.currentZ - res.doorZ) <= 0.25
          ? true
          : moveTowardPoint(res, res.doorX, res.doorZ, res.speed * clampedDt);
      if (reachedDoor) {
        if (moveTowardPoint(res, res.sidewalkX, res.sidewalkZ, res.speed * clampedDt)) {
          res.routineState = 'walking_street';
          res.waypointIndex = 0;
          res.stateTimer = 14 + (res.phase % 7);
        }
      }
    } else if (res.routineState === 'walking_street') {
      res.group.visible = true;
      res.stateTimer -= clampedDt;
      const wp = res.waypoints[res.waypointIndex % Math.max(1, res.waypoints.length)];
      if (wp && moveTowardPoint(res, wp.x, wp.z, res.speed * clampedDt)) {
        if (res.stateTimer <= 0) {
          res.routineState = 'returning_home';
        } else if (res.waypointIndex % 3 === 1) {
          res.routineState = 'plaza_pause';
          res.stateTimer = Math.max(2.0, 3.2 - (res.phase % 1.2));
        } else {
          res.waypointIndex = (res.waypointIndex + 1) % res.waypoints.length;
        }
      }
    } else if (res.routineState === 'plaza_pause') {
      res.group.visible = true;
      res.stateTimer -= clampedDt;
      res.group.rotation.y = res.homeRotY + Math.sin(elapsed * 0.8 + res.phase) * 0.45;
      if (res.stateTimer <= 0) {
        res.waypointIndex = (res.waypointIndex + 1) % Math.max(1, res.waypoints.length);
        res.routineState = 'walking_street';
        res.stateTimer = 11 + (res.phase % 6);
      }
    } else if (res.routineState === 'returning_home') {
      res.group.visible = true;
      if (moveTowardPoint(res, res.sidewalkX, res.sidewalkZ, res.speed * clampedDt)) {
        res.routineState = 'entering';
      }
    } else if (res.routineState === 'entering') {
      res.group.visible = true;
      const reachedDoor =
        Math.hypot(res.currentX - res.doorX, res.currentZ - res.doorZ) <= 0.25
          ? true
          : moveTowardPoint(res, res.doorX, res.doorZ, res.speed * clampedDt);
      if (reachedDoor && moveTowardPoint(res, res.homeX, res.homeZ, res.speed * clampedDt)) {
        res.routineState = 'inside_house';
        res.stateTimer = 7 + (res.phase % 6);
        res.group.visible = res.role === 'recipient';
      }
    }

    if (nearTown) {
      const moving =
        res.routineState === 'exiting' ||
        res.routineState === 'walking_street' ||
        res.routineState === 'returning_home' ||
        res.routineState === 'entering';
      res.group.position.set(res.currentX, res.baseY, res.currentZ);
      if (res.rig) {
        updateVillagerRigPose(res.rig, {
          dt: clampedDt,
          elapsed,
          phase: res.phase,
          moving,
          speed: res.speed,
          npcX: res.currentX,
          npcZ: res.currentZ,
          npcYaw: res.group.rotation.y,
          playerX: localPlayerX,
          playerZ: localPlayerZ,
        });
      }
    }
  }
}

export function buildThreeTowns(
  root: THREE.Group,
  mats: Ps1MaterialSet,
  interactables: InteractableInfo[],
  interactableTargets: THREE.Object3D[],
  ambientLights: THREE.PointLight[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  _trackMat: <T extends THREE.Material>(m: T) => T,
  hitProxyMat: THREE.Material,
  tagInteractable: (obj: THREE.Object3D, id: string) => void,
  textures: THREE.Texture[],
  groundSurfaceTargets?: THREE.Object3D[]
): TownAnimatedRefs {
  const townGroups = new Map<TownId, THREE.Group>();
  const townGroundSurfaceSet = new Set<THREE.Object3D>();
  const addTownGroundTarget = (obj: THREE.Object3D) => {
    townGroundSurfaceSet.add(obj);
    groundSurfaceTargets?.push(obj);
  };
  const deliveryVisuals = new Map<string, { beacon: THREE.Mesh; parcel: THREE.Object3D }>();
  const npcGroups: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const townResidents: TownResidentVisual[] = [];
  const townPhotoLandmarks: TownPhotoLandmark[] = [];

  const sporeGlowMat = mats.makeMat({
    color: 0x7ef7d4,
    emissive: 0x36c9a7,
    emissiveIntensity: 1.45,
  });
  const villagerPool = createVillagerAssetPool(mats, trackGeo, textures);
  const shopInteriorWoodMat = mats.makeMat({ color: 0x5c3c24, map: mats.cabinWallMat.map });
  const shopDoorMat = mats.makeMat({ color: 0x3a2313, map: mats.barkMat.map });
  const shopWallTrimMat = mats.makeMat({ color: 0x2c1b10, map: mats.barkMat.map });

  const signRefreshers: Array<(lang: GameLanguage) => void> = [];
  let lastSyncedSignsLang: GameLanguage | null = null;

  const paintSignCanvas = (
    ctx: CanvasRenderingContext2D,
    lines: string[],
    bgHex: string,
    borderHex: string,
    textHex: string
  ) => {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 160, 96);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 5;
    ctx.strokeRect(2, 2, 156, 92);
    ctx.fillStyle = textHex;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    lines.slice(0, 3).forEach((line, idx) => {
      ctx.fillText(line.slice(0, 20), 80, 28 + idx * 24);
    });
  };

  const createReadableSign = (
    getLines: (lang: GameLanguage) => string[],
    bgHex = '#4b3421',
    borderHex = '#2a1b10',
    textHex = '#f5e6c8'
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    paintSignCanvas(ctx, getLines('pt-BR'), bgHex, borderHex, textHex);
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    textures.push(tex);
    signRefreshers.push((lang) => {
      paintSignCanvas(ctx, getLines(lang), bgHex, borderHex, textHex);
      tex.needsUpdate = true;
    });
    return mats.makeMat(
      {
        map: tex,
        emissive: 0x45392a,
        emissiveMap: tex,
        emissiveIntensity: 0.55,
        // Keep sign text cleanly in front of backing board geometry without z-fighting
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      },
      { affineScale: 0.35 }
    );
  };

  const makeNpcFigure = (
    seedKey: string,
    townId: TownId,
    role: 'shopkeeper' | 'recipient' | 'townsfolk',
    hatColorHex: number,
    phaseOffset: number,
    variantIndex: number,
    baseY = 0.04
  ) => {
    const profile = createVillagerAppearanceProfile({
      seedKey,
      townId,
      role,
      hintHatHex: hatColorHex,
      variantIndex,
    });
    const rig = buildVillagerModel(villagerPool, profile, phaseOffset);
    npcGroups.push({ group: rig.group, baseY, phase: phaseOffset });
    return rig;
  };

  const createHouseNumberMaterial = (houseNumber: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = 440;
    canvas.height = 280;
    const ctx = canvas.getContext('2d')!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    textures.push(tex);

    const drawPlaque = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#1b1008';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Crisp brass outer border + recessed hairline frame
      ctx.strokeStyle = '#d4a348';
      ctx.lineWidth = 10;
      ctx.strokeRect(9, 9, canvas.width - 18, canvas.height - 18);
      ctx.strokeStyle = '#6e4a20';
      ctx.lineWidth = 3;
      ctx.strokeRect(21, 21, canvas.width - 42, canvas.height - 42);

      // Corner brass rivets
      ctx.fillStyle = '#e8bf6a';
      for (const [rx, ry] of [
        [29, 29],
        [canvas.width - 37, 29],
        [29, canvas.height - 37],
        [canvas.width - 37, canvas.height - 37],
      ]) {
        ctx.fillRect(rx, ry, 8, 8);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Header label "Nº"
      ctx.font = '700 40px "Silkscreen", "Press Start 2P", "Courier New", monospace';
      ctx.fillStyle = '#090502';
      ctx.fillText('Nº', canvas.width * 0.5 + 3, 66 + 3);
      ctx.fillStyle = '#e6be70';
      ctx.fillText('Nº', canvas.width * 0.5, 66);

      // Large crisp real house numeral
      const numText = String(houseNumber);
      ctx.font = '700 148px "Silkscreen", "Press Start 2P", "Courier New", monospace';
      ctx.fillStyle = '#090502';
      ctx.fillText(numText, canvas.width * 0.5 + 4, 178 + 4);
      ctx.fillStyle = '#fff3c4';
      ctx.fillText(numText, canvas.width * 0.5, 178);

      tex.needsUpdate = true;
    };

    drawPlaque();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        drawPlaque();
      });
    }

    return mats.makeMat(
      {
        map: tex,
        emissive: 0x3b2f1c,
        emissiveMap: tex,
        emissiveIntensity: 0.42,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      },
      { affineScale: 0.1 }
    );
  };

  const addHouseNumberPlaque = (
    parent: THREE.Group,
    houseNumber: number,
    x: number,
    y: number,
    z: number,
    rotY: number
  ): THREE.Group => {
    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(x, y, z);
    plaqueGroup.rotation.y = rotY;

    const backing = new THREE.Mesh(
      trackGeo(
        new THREE.BoxGeometry(
          HOUSE_NUMBER_PLAQUE_SIZE.width,
          HOUSE_NUMBER_PLAQUE_SIZE.height,
          HOUSE_NUMBER_PLAQUE_SIZE.depth
        )
      ),
      shopWallTrimMat
    );
    const frontFace = new THREE.Mesh(
      trackGeo(
        new THREE.PlaneGeometry(
          HOUSE_NUMBER_PLAQUE_SIZE.faceWidth,
          HOUSE_NUMBER_PLAQUE_SIZE.faceHeight
        )
      ),
      createHouseNumberMaterial(houseNumber)
    );
    frontFace.position.z = HOUSE_NUMBER_PLAQUE_SIZE.depth * 0.5 + 0.008;
    frontFace.renderOrder = 1;

    plaqueGroup.add(backing, frontFace);
    parent.add(plaqueGroup);
    return plaqueGroup;
  };

  const addNeighborhoodHouseDoorDecor = (
    parent: THREE.Group,
    door: (typeof NEIGHBORHOOD_HOUSE_DOORS)[number],
    townAccentMat: THREE.Material,
    wallWidthRatio: number
  ) => {
    const plaqueTf = getNeighborhoodHousePlaqueTransform(door, wallWidthRatio);
    const vestibuleDepth = Math.max(0.22, Math.abs(door.doorX - plaqueTf.wallFaceX) + 0.16);

    const g = new THREE.Group();
    g.position.set(door.doorX, 0, door.doorZ);
    g.rotation.y = door.rotY;
    const vestibule = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.34, 2.24, vestibuleDepth)),
      shopWallTrimMat
    );
    vestibule.position.set(0, 1.12, -vestibuleDepth * 0.5 + 0.04);
    const leaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.15, 0.14)), shopDoorMat);
    leaf.position.set(0, 1.08, 0);
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.22, 0.32)), shopWallTrimMat);
    lintel.position.set(0, 2.24, 0.08);
    const lamp = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), townAccentMat);
    lamp.position.set(0.75, 2.05, 0.2);
    g.add(vestibule, leaf, lintel, lamp);
    parent.add(g);
    addHouseNumberPlaque(parent, door.houseNumber, plaqueTf.x, plaqueTf.y, plaqueTf.z, plaqueTf.rotY);
  };

  // Build walkable lit interior room for a numbered delivery house matching townLayout colliders 1:1
  const addWalkableDeliveryHouseRoom = (
    parent: THREE.Group,
    spot: TownDeliverySpot,
    layout: DeliveryHouseInteriorLayout,
    wallMat: THREE.Material,
    accentMat: THREE.Material
  ) => {
    const rg = new THREE.Group();
    const rw = layout.roomMaxX - layout.roomMinX;
    const rd = layout.roomMaxZ - layout.roomMinZ;
    const rcx = (layout.roomMinX + layout.roomMaxX) * 0.5;
    const rcz = (layout.roomMinZ + layout.roomMaxZ) * 0.5;
    const wt = layout.wallThickness;
    const wh = layout.wallHeight;

    // Warm indoor floor + woven rug
    const floor = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(rw - wt, rd - wt, 2, 2)),
      shopInteriorWoodMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(rcx, 0.045, rcz);
    rg.add(floor);

    const rug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(Math.max(1.4, rw * 0.52), 0.03, Math.max(1.4, rd * 0.52))),
      mats.roofMat
    );
    rug.position.set(rcx, 0.055, rcz);
    rg.add(rug);

    const ceiling = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(rw, 0.2, rd)),
      shopInteriorWoodMat
    );
    ceiling.position.set(rcx, wh - 0.1, rcz);
    rg.add(ceiling);

    // Interior warm lantern + PointLight
    const indoorLight = new THREE.PointLight(0xffbe72, 2.5, 10, 1.35);
    indoorLight.position.set(rcx, wh - 0.65, rcz);
    rg.add(indoorLight);
    ambientLights.push(indoorLight);

    const lampOrb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 0)), accentMat);
    lampOrb.position.set(rcx, wh - 0.48, rcz);
    rg.add(lampOrb);

    // Small interior wooden table & lantern prop inside corner away from doorway
    const tableX =
      layout.facing === 'east'
        ? layout.roomMinX + 1.05
        : layout.facing === 'west'
        ? layout.roomMaxX - 1.05
        : layout.roomMinX + 1.05;
    const tableZ =
      layout.facing === 'south' ? layout.roomMaxZ - 1.05 : layout.roomMinZ + 1.05;
    const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.78, 0.9)), mats.cabinWallMat);
    table.position.set(tableX, 0.39, tableZ);
    const vase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 0.34, 6)), accentMat);
    vase.position.set(tableX, 0.96, tableZ);
    rg.add(table, vase);

    // Room walls + open front doorway + lintel
    const lintelH = wh - layout.doorHeight;
    const halfDoor = layout.doorWidth * 0.5;

    if (layout.facing === 'east' || layout.facing === 'west') {
      const frontX = layout.facing === 'east' ? layout.roomMaxX - wt * 0.5 : layout.roomMinX + wt * 0.5;
      const backX = layout.facing === 'east' ? layout.roomMinX + wt * 0.5 : layout.roomMaxX - wt * 0.5;
      const sidePanelLen = (rd - layout.doorWidth) * 0.5;

      const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wt, wh, rd)), wallMat);
      backWall.position.set(backX, wh * 0.5, rcz);
      const northWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, wh, wt)), wallMat);
      northWall.position.set(rcx, wh * 0.5, layout.roomMinZ + wt * 0.5);
      const southWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, wh, wt)), wallMat);
      southWall.position.set(rcx, wh * 0.5, layout.roomMaxZ - wt * 0.5);

      const frontN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wt, wh, sidePanelLen)), wallMat);
      frontN.position.set(frontX, wh * 0.5, layout.doorZ - halfDoor - sidePanelLen * 0.5);
      const frontS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wt, wh, sidePanelLen)), wallMat);
      frontS.position.set(frontX, wh * 0.5, layout.doorZ + halfDoor + sidePanelLen * 0.5);
      const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wt, lintelH, layout.doorWidth + 0.2)), wallMat);
      lintel.position.set(frontX, layout.doorHeight + lintelH * 0.5, layout.doorZ);

      rg.add(backWall, northWall, southWall, frontN, frontS, lintel);
    } else {
      const frontZ = layout.roomMinZ + wt * 0.5;
      const backZ = layout.roomMaxZ - wt * 0.5;
      const sidePanelLen = (rw - layout.doorWidth) * 0.5;

      const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, wh, wt)), wallMat);
      backWall.position.set(rcx, wh * 0.5, backZ);
      const westWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wt, wh, rd)), wallMat);
      westWall.position.set(layout.roomMinX + wt * 0.5, wh * 0.5, rcz);
      const eastWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wt, wh, rd)), wallMat);
      eastWall.position.set(layout.roomMaxX - wt * 0.5, wh * 0.5, rcz);

      const frontW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sidePanelLen, wh, wt)), wallMat);
      frontW.position.set(layout.doorX - halfDoor - sidePanelLen * 0.5, wh * 0.5, frontZ);
      const frontE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sidePanelLen, wh, wt)), wallMat);
      frontE.position.set(layout.doorX + halfDoor + sidePanelLen * 0.5, wh * 0.5, frontZ);
      const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(layout.doorWidth + 0.2, lintelH, wt)), wallMat);
      lintel.position.set(layout.doorX, layout.doorHeight + lintelH * 0.5, frontZ);

      rg.add(backWall, westWall, eastWall, frontW, frontE, lintel);
    }

    const interactId = `delivery-${spot.spotId}`;

    // Timber doorway trim + front porch awning + direct doorway delivery hit proxy
    const frameGroup = new THREE.Group();
    frameGroup.position.set(layout.doorX, 0, layout.doorZ);
    frameGroup.rotation.y =
      layout.facing === 'east' ? Math.PI * 0.5 : layout.facing === 'west' ? -Math.PI * 0.5 : Math.PI;
    for (const dx of [-halfDoor, halfDoor]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, layout.doorHeight, wt + 0.14)), shopWallTrimMat);
      post.position.set(dx, layout.doorHeight * 0.5, 0);
      frameGroup.add(post);
    }
    const header = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(layout.doorWidth + 0.35, 0.2, wt + 0.2)), shopWallTrimMat);
    header.position.set(0, layout.doorHeight + 0.04, 0);
    const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(layout.doorWidth + 0.85, 0.14, 1.0)), mats.roofMat);
    awning.position.set(0, layout.doorHeight + 0.42, 0.46);
    awning.rotation.x = 0.22;
    const porchLamp = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), accentMat);
    porchLamp.position.set(halfDoor + 0.35, 2.2, 0.18);
    const doorHitProxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(layout.doorWidth + 0.35, layout.doorHeight + 0.2, 0.7)),
      hitProxyMat
    );
    doorHitProxy.position.set(0, layout.doorHeight * 0.5, 0);
    frameGroup.add(header, awning, porchLamp, doorHitProxy);
    tagInteractable(frameGroup, interactId);
    interactableTargets.push(frameGroup);
    rg.add(frameGroup);

    const plaqueGroup = addHouseNumberPlaque(
      rg,
      spot.houseNumber,
      layout.plaqueX,
      layout.plaqueY,
      layout.plaqueZ,
      layout.plaqueRotY
    );
    const plaqueProxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.95, 0.78, 0.52)),
      hitProxyMat
    );
    plaqueProxy.position.set(0, 0, 0.04);
    plaqueGroup.add(plaqueProxy);
    tagInteractable(plaqueGroup, interactId);
    interactableTargets.push(plaqueGroup);

    parent.add(rg);
  };

  // Multi-story block architecture tailored per city and block footprint
  const addMushroomNeighborhoodBlock = (
    parent: THREE.Group,
    block: TownBlockSlot,
    spot: TownDeliverySpot | undefined,
    neighborhoodDoor: (typeof NEIGHBORHOOD_HOUSE_DOORS)[number] | undefined,
    variant: number
  ) => {
    const g = new THREE.Group();
    const usePurple = variant % 2 === 1;
    const capMat = usePurple ? mats.mushroomCapPurpleMat : mats.mushroomCapRedMat;
    const altCapMat = usePurple ? mats.mushroomCapRedMat : mats.mushroomCapPurpleMat;

    if (spot) {
      const h = getDeliveryHouseLayout(spot);
      addWalkableDeliveryHouseRoom(parent, spot, h, mats.mushroomStemMat, sporeGlowMat);

      // Upper 2nd floor above the walkable ground-floor room + rear mushroom tower
      const bw = h.blockMaxX - h.blockMinX;
      const bd = h.blockMaxZ - h.blockMinZ;
      const upperBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bw * 0.92, 2.4, bd * 0.92, 2, 1, 2)),
        mats.mushroomStemMat
      );
      upperBase.position.set((h.blockMinX + h.blockMaxX) * 0.5, h.wallHeight + 1.2, (h.blockMinZ + h.blockMaxZ) * 0.5);
      const rearMinX = h.facing === 'west' ? h.roomMaxX : h.blockMinX;
      const rearMaxX = h.facing === 'east' ? h.roomMinX : h.blockMaxX;
      const rearMinZ = h.facing === 'south' ? h.roomMaxZ : h.blockMinZ;
      const rearMaxZ = h.blockMaxZ;
      const rearW = Math.max(2.6, rearMaxX - rearMinX);
      const rearD = Math.max(2.6, rearMaxZ - rearMinZ);
      const rearCx = (rearMinX + rearMaxX) * 0.5;
      const rearCz = (rearMinZ + rearMaxZ) * 0.5;
      const rearBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(rearW * 0.94, h.wallHeight, rearD * 0.94, 1, 2, 1)),
        mats.mushroomStemMat
      );
      rearBody.position.set(rearCx, h.wallHeight * 0.5, rearCz);
      const stem = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(bw * 0.25, bw * 0.32, 2.4, 8)),
        mats.mushroomStemMat
      );
      stem.position.set((h.blockMinX + h.blockMaxX) * 0.5, h.wallHeight + 3.2, (h.blockMinZ + h.blockMaxZ) * 0.5);
      const cap = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(bw, bd) * 0.52, 2.8, 9)),
        capMat
      );
      cap.position.set((h.blockMinX + h.blockMaxX) * 0.5, h.wallHeight + 5.2, (h.blockMinZ + h.blockMaxZ) * 0.5);
      g.add(upperBase, rearBody, stem, cap);
      parent.add(g);
      return;
    }

    const minX = block.minX + 0.5;
    const maxX = block.maxX - 0.5;
    const minZ = block.minZ + 0.5;
    const maxZ = block.maxZ - 0.5;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const bw = maxX - minX;
    const bd = maxZ - minZ;
    const tallH = 4.2 + (variant % 3) * 1.45;

    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw * 0.84, tallH * 0.58, bd * 0.84, 2, 2, 2)),
      mats.mushroomStemMat
    );
    base.position.set(cx, tallH * 0.29, cz);
    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(bw * 0.27, bw * 0.34, tallH * 0.52, 8)),
      mats.mushroomStemMat
    );
    stem.position.set(cx, tallH * 0.72, cz);
    const cap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(bw, bd) * 0.52, 2.9, 9)),
      capMat
    );
    cap.position.set(cx, tallH + 1.35, cz);
    g.add(base, stem, cap);

    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2 + variant * 0.6;
      const r = Math.min(bw, bd) * 0.28;
      const spotMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.26, 0.42)), sporeGlowMat);
      spotMesh.position.set(cx + Math.cos(a) * r, tallH + 0.85, cz + Math.sin(a) * r);
      g.add(spotMesh);
    }

    const sx = cx + (variant % 2 === 0 ? -bw * 0.26 : bw * 0.26);
    const sz = cz + (variant % 3 === 0 ? bd * 0.22 : -bd * 0.22);
    const sideStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.45, 3.2, 7)), mats.mushroomStemMat);
    sideStem.position.set(sx, 1.6, sz);
    const sideCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.15, 1.75, 7)), altCapMat);
    sideCap.position.set(sx, 3.85, sz);
    g.add(sideStem, sideCap);

    const winF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.9, 0.14)), mats.warmWindowMat);
    winF.position.set(cx, 2.0, cz + bd * 0.42 + 0.04);
    const winB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.9, 0.14)), mats.warmWindowMat);
    winB.position.set(cx, 2.0, cz - bd * 0.42 - 0.04);
    const winL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.85)), mats.warmWindowMat);
    winL.position.set(cx - bw * 0.42 - 0.04, 2.0, cz);
    const winR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.85)), mats.warmWindowMat);
    winR.position.set(cx + bw * 0.42 + 0.04, 2.0, cz);
    g.add(winF, winB, winL, winR);

    parent.add(g);
    if (neighborhoodDoor) {
      addNeighborhoodHouseDoorDecor(parent, neighborhoodDoor, sporeGlowMat, 0.84);
    }
  };

  const addSobradoNeighborhoodBlock = (
    parent: THREE.Group,
    block: TownBlockSlot,
    spot: TownDeliverySpot | undefined,
    neighborhoodDoor: (typeof NEIGHBORHOOD_HOUSE_DOORS)[number] | undefined,
    variant: number
  ) => {
    const g = new THREE.Group();
    if (spot) {
      const h = getDeliveryHouseLayout(spot);
      addWalkableDeliveryHouseRoom(parent, spot, h, mats.stoneMat, mats.warmWindowMat);

      const bw = h.blockMaxX - h.blockMinX;
      const bd = h.blockMaxZ - h.blockMinZ;
      const cx = (h.blockMinX + h.blockMaxX) * 0.5;
      const cz = (h.blockMinZ + h.blockMaxZ) * 0.5;
      const rearMinX = h.facing === 'west' ? h.roomMaxX : h.blockMinX;
      const rearMaxX = h.facing === 'east' ? h.roomMinX : h.blockMaxX;
      const rearMinZ = h.facing === 'south' ? h.roomMaxZ : h.blockMinZ;
      const rearMaxZ = h.blockMaxZ;
      const rearW = Math.max(2.6, rearMaxX - rearMinX);
      const rearD = Math.max(2.6, rearMaxZ - rearMinZ);
      const rearBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(rearW * 0.95, h.wallHeight, rearD * 0.95, 1, 2, 1)),
        mats.stoneMat
      );
      rearBody.position.set((rearMinX + rearMaxX) * 0.5, h.wallHeight * 0.5, (rearMinZ + rearMaxZ) * 0.5);
      const upper = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bw * 0.98, 3.3, bd * 0.98, 2, 2, 2)),
        mats.townWallMat
      );
      upper.position.set(cx, h.wallHeight + 1.65, cz);
      const roof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(bw, bd) * 0.68, 2.8, 4)),
        mats.roofMat
      );
      roof.position.set(cx, h.wallHeight + 4.5, cz);
      roof.rotation.y = Math.PI / 4;
      g.add(rearBody, upper, roof);
      parent.add(g);
      return;
    }

    const minX = block.minX + 0.5;
    const maxX = block.maxX - 0.5;
    const minZ = block.minZ + 0.5;
    const maxZ = block.maxZ - 0.5;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const bw = maxX - minX;
    const bd = maxZ - minZ;

    const groundH = 2.8;
    const upperH = 3.2 + (variant % 2) * 0.9;
    const lower = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw * 0.92, groundH, bd * 0.92, 2, 2, 2)),
      mats.stoneMat
    );
    lower.position.set(cx, groundH * 0.5, cz);
    const upper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw * 0.98, upperH, bd * 0.98, 2, 2, 2)),
      mats.townWallMat
    );
    upper.position.set(cx, groundH + upperH * 0.5, cz);
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(bw, bd) * 0.68, 2.8, 4)),
      mats.roofMat
    );
    roof.position.set(cx, groundH + upperH + 1.35, cz);
    roof.rotation.y = Math.PI / 4;
    g.add(lower, upper, roof);

    if (variant % 2 === 0) {
      const tx = cx + bw * 0.24;
      const tz = cz - bd * 0.24;
      const spireBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 4.2, 2.3)), mats.stoneMat);
      spireBase.position.set(tx, groundH + upperH + 1.4, tz);
      const spireRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.9, 2.6, 4)), mats.roofMat);
      spireRoof.position.set(tx, groundH + upperH + 4.7, tz);
      spireRoof.rotation.y = Math.PI / 4;
      g.add(spireBase, spireRoof);
    }

    for (const wy of [1.55, groundH + 1.55]) {
      const wf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.0, 0.14)), mats.warmWindowMat);
      wf.position.set(cx, wy, cz + bd * 0.49);
      const wb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.0, 0.14)), mats.warmWindowMat);
      wb.position.set(cx, wy, cz - bd * 0.49);
      const wl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.0, 0.95)), mats.warmWindowMat);
      wl.position.set(cx - bw * 0.49, wy, cz);
      const wr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.0, 0.95)), mats.warmWindowMat);
      wr.position.set(cx + bw * 0.49, wy, cz);
      g.add(wf, wb, wl, wr);
    }

    parent.add(g);
    if (neighborhoodDoor) {
      addNeighborhoodHouseDoorDecor(parent, neighborhoodDoor, mats.warmWindowMat, 0.92);
    }
  };

  const addWillowNeighborhoodBlock = (
    parent: THREE.Group,
    block: TownBlockSlot,
    spot: TownDeliverySpot | undefined,
    neighborhoodDoor: (typeof NEIGHBORHOOD_HOUSE_DOORS)[number] | undefined,
    variant: number
  ) => {
    const g = new THREE.Group();
    if (spot) {
      const h = getDeliveryHouseLayout(spot);
      addWalkableDeliveryHouseRoom(parent, spot, h, mats.cabinWallMat, mats.warmWindowMat);

      const bw = h.blockMaxX - h.blockMinX;
      const bd = h.blockMaxZ - h.blockMinZ;
      const cx = (h.blockMinX + h.blockMaxX) * 0.5;
      const cz = (h.blockMinZ + h.blockMaxZ) * 0.5;
      const rearMinX = h.facing === 'west' ? h.roomMaxX : h.blockMinX;
      const rearMaxX = h.facing === 'east' ? h.roomMinX : h.blockMaxX;
      const rearMinZ = h.facing === 'south' ? h.roomMaxZ : h.blockMinZ;
      const rearMaxZ = h.blockMaxZ;
      const rearW = Math.max(2.6, rearMaxX - rearMinX);
      const rearD = Math.max(2.6, rearMaxZ - rearMinZ);
      const rearBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(rearW * 0.94, h.wallHeight, rearD * 0.94, 1, 2, 1)),
        mats.cabinWallMat
      );
      rearBody.position.set((rearMinX + rearMaxX) * 0.5, h.wallHeight * 0.5, (rearMinZ + rearMaxZ) * 0.5);
      const upper = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bw * 0.9, 2.5, bd * 0.9, 2, 1, 2)),
        mats.cabinWallMat
      );
      upper.position.set(cx, h.wallHeight + 1.25, cz);
      const roof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(bw, bd) * 0.62, 2.6, 6)),
        mats.roofMat
      );
      roof.position.set(cx, h.wallHeight + 3.6, cz);
      g.add(rearBody, upper, roof);
      parent.add(g);
      return;
    }

    const minX = block.minX + 0.5;
    const maxX = block.maxX - 0.5;
    const minZ = block.minZ + 0.5;
    const maxZ = block.maxZ - 0.5;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const bw = maxX - minX;
    const bd = maxZ - minZ;
    const bodyH = 4.6 + (variant % 3) * 1.1;

    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw * 0.88, bodyH, bd * 0.88, 2, 2, 2)),
      mats.cabinWallMat
    );
    body.position.set(cx, bodyH * 0.5, cz);
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(bw, bd) * 0.62, 2.6, 6)),
      mats.roofMat
    );
    roof.position.set(cx, bodyH + 1.25, cz);
    g.add(body, roof);

    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + variant * 0.45;
      const rootPillar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.55, 1.15, bodyH + 4.2, 8)),
        mats.willowRootMat
      );
      rootPillar.position.set(
        cx + Math.cos(a) * (bw * 0.36),
        (bodyH + 3.2) * 0.5,
        cz + Math.sin(a) * (bd * 0.36)
      );
      rootPillar.rotation.z = Math.cos(a) * 0.28;
      rootPillar.rotation.x = -Math.sin(a) * 0.28;
      g.add(rootPillar);
    }

    for (let v = 0; v < 2; v++) {
      const vx = cx + (v === 0 ? -bw * 0.32 : bw * 0.32);
      const vz = cz + (variant % 2 === 0 ? bd * 0.46 : -bd * 0.46);
      const vineA = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.75, 2.6)), mats.willowVineMat);
      vineA.position.set(vx, bodyH + 0.1, vz);
      const vineB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.75, 2.6)), mats.willowVineMat);
      vineB.position.set(vx, bodyH + 0.1, vz);
      vineB.rotation.y = Math.PI / 2;
      g.add(vineA, vineB);
    }

    const wf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.9, 0.14)), mats.warmWindowMat);
    wf.position.set(cx, 2.1, cz + bd * 0.44 + 0.04);
    const wb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.9, 0.14)), mats.warmWindowMat);
    wb.position.set(cx, 2.1, cz - bd * 0.44 - 0.04);
    const wl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.85)), mats.warmWindowMat);
    wl.position.set(cx - bw * 0.44 - 0.04, 2.1, cz);
    const wr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.85)), mats.warmWindowMat);
    wr.position.set(cx + bw * 0.44 + 0.04, 2.1, cz);
    g.add(wf, wb, wl, wr);

    parent.add(g);
    if (neighborhoodDoor) {
      addNeighborhoodHouseDoorDecor(parent, neighborhoodDoor, mats.warmWindowMat, 0.88);
    }
  };

  // Build an enclosed, walkable 3D shop interior matching townLayout colliders 1:1
  const buildWalkableTownShop = (
    townGroup: THREE.Group,
    townCenter: { x: number; z: number },
    ty: number,
    layout: ShopInteriorLayout,
    shopIdx: number
  ) => {
    const shop = SHOP_CATALOG[layout.shopId];
    const sg = new THREE.Group();
    const {
      centerX,
      centerZ,
      width,
      depth,
      wallHeight,
      wallThickness,
      doorX,
      doorZ,
      doorWidth,
      doorHeight,
      counterX,
      counterZ,
      counterWidth,
      counterDepth,
      keeperX,
      keeperZ,
      keeperRotY,
    } = layout;

    const wallMat =
      layout.townId === 'mushroom_skylight'
        ? mats.mushroomStemMat
        : layout.townId === 'mirror_bridge'
        ? mats.townWallMat
        : mats.cabinWallMat;
    const roofMat =
      layout.townId === 'mushroom_skylight'
        ? mats.mushroomCapPurpleMat
        : mats.roofMat;

    // 1. Walkable Interior Wooden Floor
    const floor = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(width - wallThickness, depth - wallThickness, 4, 4)),
      shopInteriorWoodMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(centerX, 0.045, centerZ);
    sg.add(floor);
    addTownGroundTarget(floor);

    // 2. Exterior & Interior Walls (split around 2.2m-wide open doorway at z = doorZ)
    const sideWallW = (width - doorWidth) * 0.5;
    const frontLeft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sideWallW, wallHeight, wallThickness, 2, 2, 1)),
      wallMat
    );
    frontLeft.position.set(centerX - doorWidth * 0.5 - sideWallW * 0.5, wallHeight * 0.5, doorZ + wallThickness * 0.5);

    const frontRight = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sideWallW, wallHeight, wallThickness, 2, 2, 1)),
      wallMat
    );
    frontRight.position.set(centerX + doorWidth * 0.5 + sideWallW * 0.5, wallHeight * 0.5, doorZ + wallThickness * 0.5);

    const lintelH = wallHeight - doorHeight;
    const lintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorWidth + 0.2, lintelH, wallThickness)),
      wallMat
    );
    lintel.position.set(doorX, doorHeight + lintelH * 0.5, doorZ + wallThickness * 0.5);

    const leftWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wallThickness, wallHeight, depth, 1, 2, 3)),
      wallMat
    );
    leftWall.position.set(centerX - width * 0.5 + wallThickness * 0.5, wallHeight * 0.5, centerZ);

    const rightWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wallThickness, wallHeight, depth, 1, 2, 3)),
      wallMat
    );
    rightWall.position.set(centerX + width * 0.5 - wallThickness * 0.5, wallHeight * 0.5, centerZ);

    const backWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width, wallHeight, wallThickness, 3, 2, 1)),
      wallMat
    );
    backWall.position.set(centerX, wallHeight * 0.5, centerZ + depth * 0.5 - wallThickness * 0.5);

    sg.add(frontLeft, frontRight, lintel, leftWall, rightWall, backWall);

    // Doorframe timber posts, warm front windows & roof
    for (const dx of [doorX - doorWidth * 0.5, doorX + doorWidth * 0.5]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, doorHeight + 0.15, wallThickness + 0.12)), shopWallTrimMat);
      post.position.set(dx, (doorHeight + 0.15) * 0.5, doorZ + wallThickness * 0.5);
      sg.add(post);
    }
    const headerBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorWidth + 0.4, 0.22, wallThickness + 0.18)), shopWallTrimMat);
    headerBeam.position.set(doorX, doorHeight + 0.08, doorZ + wallThickness * 0.5);

    for (const wx of [centerX - width * 0.34, centerX + width * 0.34]) {
      const fWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.05, wallThickness + 0.1)), mats.warmWindowMat);
      fWin.position.set(wx, 1.85, doorZ + wallThickness * 0.5);
      sg.add(fWin);
    }

    // Pitched overhang roof + interior ceiling rafters + exterior awning over entrance
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(width, depth) * 0.74, 2.8, 4)),
      roofMat
    );
    roof.position.set(centerX, wallHeight + 1.32, centerZ);
    roof.rotation.y = Math.PI / 4;
    const ceilingSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width - 0.1, 0.18, depth - 0.1)),
      shopInteriorWoodMat
    );
    ceilingSlab.position.set(centerX, wallHeight - 0.1, centerZ);
    const canopyMat = mats.makeMat(
      { color: shop.accentHex, map: mats.roofMat.map },
      { seasonRole: 'roof' }
    );
    const frontAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width - 0.4, 0.16, 1.45)), canopyMat);
    frontAwning.position.set(centerX, doorHeight + 0.35, doorZ - 0.58);
    frontAwning.rotation.x = -0.2;
    sg.add(headerBeam, roof, ceilingSlab, frontAwning);

    // Readable exterior shop sign hanging above the open front doorway
    const signMat = createReadableSign(
      (lang) => getShopSignLines(shop.id, lang, shop.signLines),
      '#3a2719',
      '#1e120a',
      '#ffe8be'
    );
    const signMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 0.92, 0.12)), signMat);
    signMesh.position.set(doorX, doorHeight + 1.25, doorZ - 0.22);
    signMesh.rotation.y = Math.PI; // readable when looking south (+Z) from plaza into shop door
    sg.add(signMesh);

    // Rear annex tower inside the shop's block behind back wall (matches rear collider)
    const annexH = 8.4;
    const annex = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width - 0.8, annexH, 2.5, 2, 2, 1)),
      wallMat
    );
    annex.position.set(centerX, annexH * 0.5, centerZ + depth * 0.5 + 1.75);
    const annexRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(width * 0.48, 2.2, 4)), roofMat);
    annexRoof.position.set(centerX, annexH + 1.05, centerZ + depth * 0.5 + 1.75);
    annexRoof.rotation.y = Math.PI / 4;
    sg.add(annex, annexRoof);

    // 3. Interior Counter, Shelves, Props & Warm Lamp
    const counterGroup = new THREE.Group();
    counterGroup.position.set(counterX, 0, counterZ);
    const counterMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(counterWidth, 1.04, counterDepth)),
      mats.cabinWallMat
    );
    counterMesh.position.set(0, 0.52, 0);
    const counterTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(counterWidth + 0.16, 0.1, counterDepth + 0.14)),
      shopWallTrimMat
    );
    counterTop.position.set(0, 1.05, 0);

    const propMat = mats.makeMat({
      color: shop.accentHex,
      emissive: shop.accentHex,
      emissiveIntensity: 1.15,
    });
    const prop1 = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), propMat);
    prop1.position.set(-0.85, 1.28, 0);
    const prop2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.18, 0.36, 6)), mats.brassMat);
    prop2.position.set(0.85, 1.28, 0);

    // Left & right interior display shelves stocked with colored jars/props
    for (const sx of [layout.interiorMinX + 0.32, layout.interiorMaxX - 0.32]) {
      const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 1.35, 2.5)), shopWallTrimMat);
      shelf.position.set(sx, 0.68, centerZ - 0.8);
      sg.add(shelf);
      for (const pz of [-1.45, -0.8, -0.15]) {
        const jar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.32, 6)), propMat);
        jar.position.set(sx, 1.52, centerZ + pz);
        sg.add(jar);
      }
    }

    // Back wall shelving behind shopkeeper
    const backShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.1, 0.45)), shopWallTrimMat);
    backShelf.position.set(centerX, 1.05, layout.interiorMaxZ - 0.25);
    sg.add(backShelf);

    // Hanging interior shop chandelier
    const lampCord = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.4, 0.08)), mats.barkMat);
    lampCord.position.set(centerX, wallHeight - 0.8, centerZ);
    const lampShade = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), propMat);
    lampShade.position.set(centerX, wallHeight - 1.55, centerZ);
    sg.add(lampCord, lampShade);

    const interiorLight = new THREE.PointLight(0xffb869, 3.2, 14, 1.3);
    interiorLight.position.set(centerX, wallHeight - 1.9, centerZ - 0.4);
    sg.add(interiorLight);
    ambientLights.push(interiorLight);

    // Shopkeeper NPC standing inside behind the counter
    const keeperId = SHOPKEEPER_BESTIARY_ID_BY_SHOP[shop.id];
    const keeperRig = makeNpcFigure(
      keeperId,
      shop.townId,
      'shopkeeper',
      shop.accentHex,
      centerX * 0.31,
      shopIdx,
      0.045
    );
    const keeper = keeperRig.group;
    keeper.position.set(keeperX, 0.045, keeperZ);
    keeper.rotation.y = keeperRotY;
    sg.add(keeper);

    townResidents.push({
      id: keeperId,
      townId: shop.townId,
      name: shop.keeperName,
      role: 'shopkeeper',
      routineState: 'inside_house',
      stateTimer: 0,
      currentX: keeperX,
      currentZ: keeperZ,
      doorX: layout.doorX,
      doorZ: layout.doorZ,
      sidewalkX: layout.doorX,
      sidewalkZ: layout.doorZ - 1.2,
      waypoints: [],
      waypointIndex: 0,
      speed: 0,
      group: keeper,
      rig: keeperRig,
      baseY: 0.045,
      phase: centerX * 0.31,
      homeX: keeperX,
      homeZ: keeperZ,
      homeRotY: keeperRotY,
    });

    // Interactive counter proxy inside the shop
    const proxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(counterWidth + 0.5, 2.4, counterDepth + 1.2)),
      hitProxyMat
    );
    proxy.position.set(0, 1.2, 0);
    counterGroup.add(counterMesh, counterTop, prop1, prop2, proxy);

    const interactId = `shop-${shop.id}`;
    tagInteractable(counterGroup, interactId);
    sg.add(counterGroup);
    townGroup.add(sg);
    interactableTargets.push(counterGroup);

    interactables.push({
      id: interactId,
      kind: 'shop_counter',
      shopId: shop.id,
      townId: shop.townId,
      label: `${shop.name} · ${shop.keeperName}`,
      hint: `[E] ${shop.name}`,
      x: townCenter.x + counterX,
      y: ty + 1.25,
      z: townCenter.z + counterZ,
      radius: 3.2,
    });
  };

  const townSpecs: Array<{
    meta: (typeof TOWN_METADATA)[number];
  }> = [
    { meta: TOWN_METADATA[0] },
    { meta: TOWN_METADATA[1] },
    { meta: TOWN_METADATA[2] },
  ];

  for (const spec of townSpecs) {
    const { meta } = spec;
    const cx = meta.center.x;
    const cz = meta.center.z;
    const townGroup = new THREE.Group();
    const ty = groundHeightAt(cx, cz);
    townGroup.position.set(cx, ty, cz);

    const townFloorMat = meta.id === 'mirror_bridge' ? mats.wetStoneMat : mats.roadMat;

    // 1. Multi-block Paved Street Grid (62m x 62m):
    // Central Grand N-S and E-W Avenues (8m wide), secondary streets (4m wide at +/-17.5), outer ring (at +/-30)
    const gridLen = TOWN_HALF_EXTENT * 2 + 2; // 64m
    const nsMain = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, gridLen, 4, 24)), townFloorMat);
    nsMain.rotation.x = -Math.PI / 2;
    nsMain.position.set(0, 0.03, 0);

    const ewMain = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(gridLen, 8.2, 24, 4)), townFloorMat);
    ewMain.rotation.x = -Math.PI / 2;
    ewMain.position.set(0, 0.033, 0);

    const plazaDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(6.2, 16)), townFloorMat);
    plazaDisc.rotation.x = -Math.PI / 2;
    plazaDisc.position.set(0, 0.038, 0);

    townGroup.add(nsMain, ewMain, plazaDisc);
    addTownGroundTarget(nsMain);
    addTownGroundTarget(ewMain);
    addTownGroundTarget(plazaDisc);

    for (const sOffset of [-17.5, 17.5]) {
      const sideNS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, gridLen, 2, 24)), townFloorMat);
      sideNS.rotation.x = -Math.PI / 2;
      sideNS.position.set(sOffset, 0.028, 0);
      const sideEW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(gridLen, 4.4, 24, 2)), townFloorMat);
      sideEW.rotation.x = -Math.PI / 2;
      sideEW.position.set(0, 0.031, sOffset);
      townGroup.add(sideNS, sideEW);
      addTownGroundTarget(sideNS);
      addTownGroundTarget(sideEW);
    }

    for (const ring of [-30, 30]) {
      const ringNS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, gridLen, 2, 24)), townFloorMat);
      ringNS.rotation.x = -Math.PI / 2;
      ringNS.position.set(ring, 0.025, 0);
      const ringEW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(gridLen, 3.4, 24, 2)), townFloorMat);
      ringEW.rotation.x = -Math.PI / 2;
      ringEW.position.set(0, 0.027, ring);
      townGroup.add(ringNS, ringEW);
      addTownGroundTarget(ringNS);
      addTownGroundTarget(ringEW);
    }

    // Plaza benches
    for (const bxBench of [-3.4, 3.4]) {
      const benchSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.12, 1.6)), mats.cabinWallMat);
      benchSeat.position.set(bxBench, 0.42, -1.6);
      const legA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.4, 0.14)), mats.barkMat);
      legA.position.set(bxBench, 0.2, -2.18);
      const legB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.4, 0.14)), mats.barkMat);
      legB.position.set(bxBench, 0.2, -1.02);
      townGroup.add(benchSeat, legA, legB);
    }

    // 2. Build all 14 residential/neighborhood blocks (2 inner south blocks house the walkable shops)
    const spots = TOWN_DELIVERY_SPOTS[meta.id];
    const spotByBlock = new Map<string, TownDeliverySpot>();
    for (const s of spots) spotByBlock.set(s.blockId, s);
    const doorByBlock = new Map<string, (typeof NEIGHBORHOOD_HOUSE_DOORS)[number]>();
    for (const d of NEIGHBORHOOD_HOUSE_DOORS) doorByBlock.set(d.blockId, d);

    TOWN_BLOCK_SLOTS.forEach((block, idx) => {
      if (block.kind === 'shop_west' || block.kind === 'shop_east') return;
      const spot = spotByBlock.get(block.id);
      const neighborhoodDoor = doorByBlock.get(block.id);
      if (meta.id === 'mushroom_skylight') {
        addMushroomNeighborhoodBlock(townGroup, block, spot, neighborhoodDoor, idx);
      } else if (meta.id === 'mirror_bridge') {
        addSobradoNeighborhoodBlock(townGroup, block, spot, neighborhoodDoor, idx);
      } else {
        addWillowNeighborhoodBlock(townGroup, block, spot, neighborhoodDoor, idx);
      }
    });

    // 3. City-specific Water / Streetlamps / Atmospheric Props
    const streetLampSpots: Array<[number, number]> = [
      [-3.5, -3.5],
      [3.5, -3.5],
      [-3.5, 3.5],
      [3.5, 3.5],
      [-3.5, -14.5],
      [3.5, -14.5],
      [-3.5, 14.5],
      [3.5, 14.5],
      [-3.5, -26.5],
      [3.5, -26.5],
      [-15.8, -4.2],
      [15.8, -4.2],
      [-15.8, 15.2],
      [15.8, 15.2],
      [-15.8, -15.2],
      [15.8, -15.2],
    ];

    if (meta.id === 'mushroom_skylight') {
      for (const [lx, lz] of streetLampSpots) {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 2.25, 6)), mats.barkMat);
        post.position.set(lx, 1.12, lz);
        const spore = new THREE.Mesh(
          trackGeo(new THREE.OctahedronGeometry(0.28, 0)),
          Math.abs(lx) < 5 && Math.abs(lz) < 5 ? sporeGlowMat : mats.warmWindowMat
        );
        spore.position.set(lx, 2.35, lz);
        townGroup.add(post, spore);
      }
    } else if (meta.id === 'mirror_bridge') {
      // Grand reflective canal down x = 0 spanning the full 62m town + 5 wide wooden plank bridges
      const canal = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.35, gridLen - 2, 2, 24)),
        mats.darkMirrorWaterMat
      );
      canal.rotation.x = -Math.PI / 2;
      canal.position.set(0, 0.055, 0);
      townGroup.add(canal);
      addTownGroundTarget(canal);

      for (const bz of MIRROR_BRIDGE_Z_CENTERS) {
        const bridgeDeck = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(5.1, 0.22, 5.8, 2, 1, 3)),
          mats.cabinWallMat
        );
        bridgeDeck.position.set(0, 0.12, bz);
        townGroup.add(bridgeDeck);
        addTownGroundTarget(bridgeDeck);
      }

      for (const [lx, lz] of streetLampSpots) {
        const px = Math.abs(lx) < 4 ? Math.sign(lx) * 2.55 : lx;
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 2.25, 0.16)), mats.stoneMat);
        post.position.set(px, 1.12, lz);
        const lantern = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.36, 0.3)), mats.warmWindowMat);
        lantern.position.set(px, 2.38, lz);
        townGroup.add(post, lantern);
      }
    } else {
      for (const [lx, lz] of streetLampSpots) {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 2.25, 6)), mats.willowRootMat);
        post.position.set(lx, 1.12, lz);
        const bulb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.26, 0)), mats.warmWindowMat);
        bulb.position.set(lx, 2.35, lz);
        townGroup.add(post, bulb);
      }
    }

    // 4. Readable Entrance Sign at South Avenue Gate (-3.1, -30.5) & Central Plaza Sign (3.1, -3.5)
    // Both posts are mounted cleanly BEHIND their solid wooden backing panels, with text planes
    // offset +8mm forward and lowered to comfortable player reading height.
    const entSign = TOWN_SIGNPOST_LAYOUT.entrance;
    const townSignGroup = new THREE.Group();
    townSignGroup.position.set(-3.1, 0, -30.5);
    townSignGroup.rotation.y = Math.PI;
    const sPost = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(entSign.postWidth, entSign.postHeight, entSign.postDepth)),
      mats.barkMat
    );
    sPost.position.set(0, entSign.postCenterY, entSign.postCenterZ);
    const sBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(entSign.boardWidth, entSign.boardHeight, entSign.boardDepth)),
      mats.cabinWallMat
    );
    sBoard.position.y = entSign.boardCenterY;
    const sFrontFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(entSign.textWidth, entSign.textHeight)),
      createReadableSign(
        (lang) => getTownEntranceSignLines(meta.id, lang, meta.signMainLines),
        '#4a321f',
        '#26170c',
        '#f5e4c3'
      )
    );
    sFrontFace.position.set(0, entSign.boardCenterY, entSign.textOffsetZ);
    sFrontFace.renderOrder = 1;
    const sProxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.4, entSign.proxyHeight, 1.0)),
      hitProxyMat
    );
    sProxy.position.y = entSign.proxyCenterY;
    townSignGroup.add(sPost, sBoard, sFrontFace, sProxy);
    const townSignId = `sign-town-${meta.id}`;
    tagInteractable(townSignGroup, townSignId);
    townGroup.add(townSignGroup);
    interactableTargets.push(townSignGroup);
    interactables.push({
      id: townSignId,
      kind: 'signpost',
      label: `Placa · ${meta.name}`,
      hint: meta.signMainLines.join(' · '),
      x: cx - 3.1,
      y: ty + entSign.boardCenterY,
      z: cz - 30.5,
      radius: 3.2,
    });

    const alleyLines =
      meta.id === 'mushroom_skylight'
        ? ['PRACA DOS ESPOROS', '< ATELIE LANTERNAS', 'ARMAZEM BOLSOS >']
        : meta.id === 'mirror_bridge'
        ? ['PRACA DO CANAL', '< FRASCOS & ROLHAS', 'BANCA DE MAPAS >']
        : ['PRACA DO SALGUEIRO', '< BOTICA DE VIAGEM', 'OFICINA LIBELULA >'];
    const alSign = TOWN_SIGNPOST_LAYOUT.alley;
    const alleySignGroup = new THREE.Group();
    alleySignGroup.position.set(3.1, 0, -3.5);
    alleySignGroup.rotation.y = Math.PI * 0.88;
    const aPost = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(alSign.postWidth, alSign.postHeight, alSign.postDepth)),
      mats.barkMat
    );
    aPost.position.set(0, alSign.postCenterY, alSign.postCenterZ);
    const aBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(alSign.boardWidth, alSign.boardHeight, alSign.boardDepth)),
      mats.cabinWallMat
    );
    aBoard.position.y = alSign.boardCenterY;
    const aFrontFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(alSign.textWidth, alSign.textHeight)),
      createReadableSign(
        (lang) => getTownAlleySignLines(meta.id, lang, alleyLines),
        '#46301d',
        '#24160b',
        '#f8e6c6'
      )
    );
    aFrontFace.position.set(0, alSign.boardCenterY, alSign.textOffsetZ);
    aFrontFace.renderOrder = 1;
    const aProxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.9, alSign.proxyHeight, 0.9)),
      hitProxyMat
    );
    aProxy.position.y = alSign.proxyCenterY;
    alleySignGroup.add(aPost, aBoard, aFrontFace, aProxy);
    const alleySignId = `sign-alley-${meta.id}`;
    tagInteractable(alleySignGroup, alleySignId);
    townGroup.add(alleySignGroup);
    interactableTargets.push(alleySignGroup);
    interactables.push({
      id: alleySignId,
      kind: 'signpost',
      label: `Placa da Praça · ${meta.name}`,
      hint: alleyLines.join(' · '),
      x: cx + 3.1,
      y: ty + alSign.boardCenterY,
      z: cz - 3.5,
      radius: 3.2,
    });

    // 5. Distributed House Delivery Spots (6 houses across the city blocks per town)
    const beaconMat = mats.makeMat({
      color: meta.accentHex,
      emissive: meta.accentHex,
      emissiveIntensity: 1.65,
    });

    const buildStreetLoop = (side: 'west' | 'east', idxOffset: number) => {
      const westSide: Array<{ x: number; z: number }> = [
        { x: -17.6, z: -24.0 },
        { x: -17.6, z: 0.0 },
        { x: -2.4, z: 0.0 },
        { x: 2.4, z: 0.0 },
        { x: -2.4, z: 0.0 },
        { x: -2.4, z: -12.0 },
        { x: -2.4, z: -24.0 },
        { x: -17.6, z: -24.0 },
        { x: -17.6, z: 17.5 },
        { x: -2.4, z: 17.5 },
        { x: -2.4, z: 0.0 },
        { x: -17.6, z: 0.0 },
      ];
      const eastSide: Array<{ x: number; z: number }> = [
        { x: 17.6, z: -24.0 },
        { x: 17.6, z: 0.0 },
        { x: 2.4, z: 0.0 },
        { x: -2.4, z: 0.0 },
        { x: 2.4, z: 0.0 },
        { x: 2.4, z: -12.0 },
        { x: 2.4, z: -24.0 },
        { x: 17.6, z: -24.0 },
        { x: 17.6, z: 17.5 },
        { x: 2.4, z: 17.5 },
        { x: 2.4, z: 0.0 },
        { x: 17.6, z: 0.0 },
      ];
      const base = side === 'west' ? westSide : eastSide;
      const shift = idxOffset % base.length;
      return [...base.slice(shift), ...base.slice(0, shift)];
    };

    spots.forEach((spot, spotIdx) => {
      const phase = cx * 0.09 + spotIdx * 1.15;
      const villagerId = spot.bestiaryResidentId ?? `res_${spot.spotId}`;
      const villagerRig = makeNpcFigure(
        villagerId,
        meta.id,
        'recipient',
        spot.hatHex,
        phase,
        spotIdx,
        0.055
      );
      const villager = villagerRig.group;
      villager.position.set(spot.porchX, 0.055, spot.porchZ);
      villager.rotation.y = spot.rotY;
      townGroup.add(villager);

      const houseLayout = getDeliveryHouseLayout(spot);
      const side: 'west' | 'east' = spot.porchX < 0 ? 'west' : 'east';
      const sidewalkX =
        houseLayout.facing === 'east'
          ? houseLayout.doorX + 2.0
          : houseLayout.facing === 'west'
          ? houseLayout.doorX - 2.0
          : houseLayout.doorX;
      const sidewalkZ = houseLayout.facing === 'south' ? houseLayout.doorZ - 2.2 : houseLayout.doorZ;

      townResidents.push({
        id: villagerId,
        townId: meta.id,
        name: spot.bestiaryResidentId
          ? BESTIARY_ENTRY_BY_ID[spot.bestiaryResidentId].name
          : spot.recipientName,
        role: 'recipient',
        recipientIndex: spotIdx,
        spotId: spot.spotId,
        houseNumber: spot.houseNumber,
        pinnedInside: true,
        routineState: 'inside_house',
        stateTimer: 4 + (spotIdx % 4) * 2.5,
        currentX: spot.porchX,
        currentZ: spot.porchZ,
        doorX: houseLayout.doorX,
        doorZ: houseLayout.doorZ,
        sidewalkX,
        sidewalkZ,
        waypoints: buildStreetLoop(side, spotIdx * 2),
        waypointIndex: 0,
        speed: 1.55 + (spotIdx % 3) * 0.14,
        group: villager,
        rig: villagerRig,
        baseY: 0.055,
        phase,
        homeX: spot.porchX,
        homeZ: spot.porchZ,
        homeRotY: spot.rotY,
      });

      const postGroup = new THREE.Group();
      postGroup.position.set(spot.standX, 0, spot.standZ);
      const stand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 1.04, 0.88)), mats.cabinWallMat);
      stand.position.y = 0.52;
      postGroup.add(stand);

      const beacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), beaconMat);
      beacon.position.y = 2.45;
      beacon.visible = false;
      postGroup.add(beacon);

      const parcelGroup = new THREE.Group();
      parcelGroup.visible = false;

      const postProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 2.2, 1.9)), hitProxyMat);
      postProxy.position.y = 1.1;
      postGroup.add(postProxy);

      const interactId = `delivery-${spot.spotId}`;
      const villagerHitProxy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.95, 1.9, 0.95)),
        hitProxyMat
      );
      villagerHitProxy.position.y = 0.95;
      villager.add(villagerHitProxy);
      tagInteractable(villager, interactId);
      interactableTargets.push(villager);

      tagInteractable(postGroup, interactId);
      townGroup.add(postGroup);
      interactableTargets.push(postGroup);
      deliveryVisuals.set(spot.spotId, { beacon, parcel: parcelGroup });

      interactables.push({
        id: interactId,
        kind: 'delivery_box',
        townId: meta.id,
        label: `${spot.recipientName} · Casa Nº ${spot.houseNumber}`,
        hint: '[E] Falar com Morador',
        x: cx + spot.standX,
        y: ty + 1.3,
        z: cz + spot.standZ,
        radius: 3.3,
      });
    });

    // Ambient neighborhood townsfolk with active street/house routines (some strolling, some resting inside)
    const ambientHats = [0x9bd6a4, 0x8db6ff, 0xf5c87a, 0xd8a6ff, 0x7ee3d2, 0xf2a79b];
    NEIGHBORHOOD_HOUSE_DOORS.slice(0, 6).forEach((door, ambIdx) => {
      const phase = cx * 0.13 + ambIdx * 1.47;
      const townfolkId = `townsfolk_${meta.id}_${door.houseNumber}`;
      const villagerRig = makeNpcFigure(
        townfolkId,
        meta.id,
        'townsfolk',
        ambientHats[ambIdx % ambientHats.length],
        phase,
        ambIdx + 6,
        0.038
      );
      const villager = villagerRig.group;
      const startsOutside = ambIdx % 2 === 0;
      const waypoints = buildStreetLoop(door.side, ambIdx * 2 + 1);
      const startWp = waypoints[0] ?? { x: door.sidewalkX, z: door.sidewalkZ };
      const initX = startsOutside ? startWp.x : door.doorX;
      const initZ = startsOutside ? startWp.z : door.doorZ;
      villager.position.set(initX, 0.038, initZ);
      villager.rotation.y = door.rotY;
      villager.visible = startsOutside;
      townGroup.add(villager);

      townResidents.push({
        id: townfolkId,
        townId: meta.id,
        name: `Morador da Casa Nº ${door.houseNumber}`,
        role: 'townsfolk',
        houseNumber: door.houseNumber,
        pinnedInside: false,
        routineState: startsOutside ? 'walking_street' : 'inside_house',
        stateTimer: startsOutside ? 10 + ambIdx * 2 : 3.5 + ambIdx * 1.8,
        currentX: initX,
        currentZ: initZ,
        doorX: door.doorX,
        doorZ: door.doorZ,
        sidewalkX: door.sidewalkX,
        sidewalkZ: door.sidewalkZ,
        waypoints,
        waypointIndex: startsOutside ? 1 : 0,
        speed: 1.45 + (ambIdx % 3) * 0.16,
        group: villager,
        rig: villagerRig,
        baseY: 0.038,
        phase,
        homeX: door.doorX,
        homeZ: door.doorZ,
        homeRotY: door.rotY,
      });
    });

    // 6. Build the 2 Walkable Enclosed Shops in the Inner South Blocks
    const [westShop, eastShop] = SHOPS_BY_TOWN[meta.id];
    buildWalkableTownShop(townGroup, meta.center, ty, westShop, 0);
    buildWalkableTownShop(townGroup, meta.center, ty, eastShop, 1);

    // 7. Distributed Street & Avenue Lights across the expanded 62x62m blocks
    const plazaLight = new THREE.PointLight(0xffb463, 4.2, 34, 1.3);
    plazaLight.position.set(0, 3.6, -1.0);
    const southGateLight = new THREE.PointLight(0xffaa55, 3.4, 30, 1.35);
    southGateLight.position.set(0, 3.3, -24.0);
    const northAvLight = new THREE.PointLight(meta.accentHex, 3.2, 30, 1.35);
    northAvLight.position.set(0, 3.4, 18.0);
    const westStreetLight = new THREE.PointLight(0xffb463, 2.8, 26, 1.4);
    westStreetLight.position.set(-17.5, 3.2, 2.0);
    const eastStreetLight = new THREE.PointLight(0xffb463, 2.8, 26, 1.4);
    eastStreetLight.position.set(17.5, 3.2, 2.0);
    townGroup.add(plazaLight, southGateLight, northAvLight, westStreetLight, eastStreetLight);
    ambientLights.push(plazaLight, southGateLight, northAvLight, westStreetLight, eastStreetLight);

    // 8. Polaroid Bestiary Landmarks covering avenues, signposts, and neighborhood blocks
    const townBestiaryId = TOWN_BESTIARY_ID_BY_TOWN[meta.id];
    townPhotoLandmarks.push(
      {
        id: townBestiaryId,
        townId: meta.id,
        label: `Placa · ${meta.name}`,
        x: cx - 3.1,
        y: ty + TOWN_SIGNPOST_LAYOUT.entrance.landmarkOffsetY,
        z: cz - 30.5,
        radius: 3.2,
      },
      {
        id: townBestiaryId,
        townId: meta.id,
        label: `Praça · ${meta.name}`,
        x: cx,
        y: ty + 2.4,
        z: cz,
        radius: 6.0,
      }
    );
    for (const b of TOWN_BLOCK_SLOTS) {
      townPhotoLandmarks.push({
        id: townBestiaryId,
        townId: meta.id,
        label: meta.name,
        x: cx + b.centerX,
        y: ty + 3.2,
        z: cz + b.centerZ,
        radius: 5.5,
      });
    }

    mergeStaticGroupMeshes(townGroup, {
      trackGeo,
      groundSurfaceSet: townGroundSurfaceSet,
      groundSurfaceTargets,
    });
    townGroups.set(meta.id, townGroup);
    root.add(townGroup);
  }

  // Shortcut Trail Markers (revealed when Banca de Mapas shortcut chart is bought)
  const shortcutMarkersGroup = new THREE.Group();
  shortcutMarkersGroup.visible = false;
  const shortcutMat = mats.makeMat({
    color: 0x73ffce,
    emissive: 0x26c793,
    emissiveIntensity: 1.5,
  });
  for (const [sx, sz] of SHORTCUT_TRAIL_POINTS) {
    const sy = groundHeightAt(sx, sz);
    const cairn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.3, 0.8, 6)), mats.stoneMat);
    cairn.position.set(sx, sy + 0.4, sz);
    const crystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), shortcutMat);
    crystal.position.set(sx, sy + 1.15, sz);
    shortcutMarkersGroup.add(cairn, crystal);
  }
  mergeStaticGroupMeshes(shortcutMarkersGroup, { trackGeo });
  root.add(shortcutMarkersGroup);

  const syncTownSignsLanguage = (lang: GameLanguage) => {
    if (lastSyncedSignsLang === lang) return;
    lastSyncedSignsLang = lang;
    for (const refresh of signRefreshers) {
      refresh(lang);
    }
  };

  return {
    townGroups,
    deliveryVisuals,
    npcGroups,
    townResidents,
    townPhotoLandmarks,
    shortcutMarkersGroup,
    syncTownSignsLanguage,
  };
}

// Re-export SHOP_INTERIOR_LAYOUTS so engine/tests can inspect exact interior coordinates cleanly
export { SHOP_INTERIOR_LAYOUTS };
