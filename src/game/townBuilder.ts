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
import {
  AMANITA_WORKSHOP_LOCAL,
  MIRROR_BRIDGE_SIDE_LAKES,
  MIRROR_MEETING_HALL_LOCAL,
  WILLOW_ROOT_OVERPASS_ARCHES,
} from './worldLoreLandmarks';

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
  currentSpeed?: number;
  blockedTimer?: number;
  useStreetGraph?: boolean;
  doorStage?: 'to_door' | 'to_dest';
  progressAnchorX?: number;
  progressAnchorZ?: number;
  progressStuckTimer?: number;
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
  updateTownAtmosphere: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    nightFactor: number,
    enableParticles?: boolean
  ) => void;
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
    res.doorStage = undefined;
    res.blockedTimer = 0;
    res.progressStuckTimer = 0;
    res.group.visible = true;
    res.group.position.set(res.homeX, sampleTownNpcSurfaceY(res, res.homeX, res.homeZ), res.homeZ);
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
      res.doorStage = undefined;
      res.blockedTimer = 0;
      res.progressStuckTimer = 0;
      res.currentX = res.homeX;
      res.currentZ = res.homeZ;
      res.group.visible = true;
      res.group.position.set(res.homeX, sampleTownNpcSurfaceY(res, res.homeX, res.homeZ), res.homeZ);
      res.group.rotation.y = res.homeRotY;
    }
  }
}

export function buildTownStreetWaypoints(
  side: 'west' | 'east',
  idxOffset: number,
  laneOffset = 0
): Array<{ x: number; z: number }> {
  const laneX = Math.max(-0.85, Math.min(0.85, laneOffset));
  const aveOffset = laneX * 0.35;
  const westSide: Array<{ x: number; z: number }> = [
    { x: -17.5 + laneX, z: -17.5 + laneX * 0.5 },
    { x: -2.35 + aveOffset, z: -17.5 + laneX * 0.5 },
    { x: -2.35 + aveOffset, z: -12.0 },
    { x: -2.35 + aveOffset, z: 0.0 + laneX * 0.5 },
    { x: 2.35 + aveOffset, z: 0.0 + laneX * 0.5 },
    { x: 2.35 + aveOffset, z: 12.0 },
    { x: -2.35 + aveOffset, z: 12.0 },
    { x: -2.35 + aveOffset, z: 17.5 + laneX * 0.5 },
    { x: -17.5 + laneX, z: 17.5 + laneX * 0.5 },
    { x: -17.5 + laneX, z: 0.0 + laneX * 0.5 },
  ];
  const eastSide: Array<{ x: number; z: number }> = [
    { x: 17.5 + laneX, z: -17.5 + laneX * 0.5 },
    { x: 2.35 + aveOffset, z: -17.5 + laneX * 0.5 },
    { x: 2.35 + aveOffset, z: -12.0 },
    { x: 2.35 + aveOffset, z: 0.0 + laneX * 0.5 },
    { x: -2.35 + aveOffset, z: 0.0 + laneX * 0.5 },
    { x: -2.35 + aveOffset, z: 12.0 },
    { x: 2.35 + aveOffset, z: 12.0 },
    { x: 2.35 + aveOffset, z: 17.5 + laneX * 0.5 },
    { x: 17.5 + laneX, z: 17.5 + laneX * 0.5 },
    { x: 17.5 + laneX, z: 0.0 + laneX * 0.5 },
  ];
  const base = side === 'west' ? westSide : eastSide;
  const shift = ((idxOffset % base.length) + base.length) % base.length;
  return [...base.slice(shift), ...base.slice(0, shift)];
}

export const NPC_ARRIVAL_TOLERANCE = 0.3;

interface TownStreetNode {
  id: string;
  x: number;
  z: number;
  neighbors: number[];
}

const RAW_TOWN_STREET_NODES: ReadonlyArray<{ id: string; x: number; z: number; adj: readonly string[] }> = [
  // West Side Street (x = -17.5)
  { id: 'w_s24', x: -17.5, z: -24.0, adj: ['w_s17'] },
  { id: 'w_s17', x: -17.5, z: -17.5, adj: ['w_s24', 'w_s10', 's_w10'] },
  { id: 'w_s10', x: -17.5, z: -9.8, adj: ['w_s17', 'w_0'] },
  { id: 'w_0', x: -17.5, z: 0.0, adj: ['w_s10', 'w_n10', 'avw_0'] },
  { id: 'w_n10', x: -17.5, z: 9.8, adj: ['w_0', 'w_n17'] },
  { id: 'w_n17', x: -17.5, z: 17.5, adj: ['w_n10', 'w_n24', 'n_w10'] },
  { id: 'w_n24', x: -17.5, z: 24.0, adj: ['w_n17'] },

  // South & North cross-street mid-stops for porch sidewalks
  { id: 's_w10', x: -9.8, z: -17.5, adj: ['w_s17', 'avw_s17'] },
  { id: 's_e10', x: 9.8, z: -17.5, adj: ['ave_s17', 'e_s17'] },
  { id: 'n_w10', x: -9.8, z: 17.5, adj: ['w_n17', 'avw_n17'] },
  { id: 'n_e10', x: 9.8, z: 17.5, adj: ['ave_n17', 'e_n17'] },

  // West Main Avenue (x = -2.05, clear of benches & Mirror Bridge canal)
  { id: 'avw_s24', x: -2.05, z: -24.0, adj: ['avw_s17', 'ave_s24'] },
  { id: 'avw_s17', x: -2.05, z: -17.5, adj: ['avw_s24', 'avw_s12', 's_w10'] },
  { id: 'avw_s12', x: -2.05, z: -12.0, adj: ['avw_s17', 'avw_s10', 'ave_s12'] },
  { id: 'avw_s10', x: -2.05, z: -9.8, adj: ['avw_s12', 'avw_0'] },
  { id: 'avw_0', x: -2.05, z: 0.0, adj: ['avw_s10', 'avw_n12', 'w_0', 'ave_0'] },
  { id: 'avw_n12', x: -2.05, z: 12.0, adj: ['avw_0', 'avw_n17', 'ave_n12'] },
  { id: 'avw_n17', x: -2.05, z: 17.5, adj: ['avw_n12', 'avw_n24', 'n_w10'] },
  { id: 'avw_n24', x: -2.05, z: 24.0, adj: ['avw_n17', 'ave_n24'] },

  // East Main Avenue (x = +2.05, clear of plaza signpost, benches & canal)
  { id: 'ave_s24', x: 2.05, z: -24.0, adj: ['ave_s17', 'avw_s24'] },
  { id: 'ave_s17', x: 2.05, z: -17.5, adj: ['ave_s24', 'ave_s12', 's_e10'] },
  { id: 'ave_s12', x: 2.05, z: -12.0, adj: ['ave_s17', 'ave_s10', 'avw_s12'] },
  { id: 'ave_s10', x: 2.05, z: -9.8, adj: ['ave_s12', 'ave_0'] },
  { id: 'ave_0', x: 2.05, z: 0.0, adj: ['ave_s10', 'ave_n12', 'avw_0', 'e_0'] },
  { id: 'ave_n12', x: 2.05, z: 12.0, adj: ['ave_0', 'ave_n17', 'avw_n12'] },
  { id: 'ave_n17', x: 2.05, z: 17.5, adj: ['ave_n12', 'ave_n24', 'n_e10'] },
  { id: 'ave_n24', x: 2.05, z: 24.0, adj: ['ave_n17', 'avw_n24'] },

  // East Side Street (x = +17.5)
  { id: 'e_s24', x: 17.5, z: -24.0, adj: ['e_s17'] },
  { id: 'e_s17', x: 17.5, z: -17.5, adj: ['e_s24', 'e_s10', 's_e10'] },
  { id: 'e_s10', x: 17.5, z: -9.8, adj: ['e_s17', 'e_0'] },
  { id: 'e_0', x: 17.5, z: 0.0, adj: ['e_s10', 'e_n10', 'ave_0'] },
  { id: 'e_n10', x: 17.5, z: 9.8, adj: ['e_0', 'e_n17'] },
  { id: 'e_n17', x: 17.5, z: 17.5, adj: ['e_n10', 'e_n24', 'n_e10'] },
  { id: 'e_n24', x: 17.5, z: 24.0, adj: ['e_n17'] },
];

export const TOWN_STREET_NODES: ReadonlyArray<TownStreetNode> = (() => {
  const indexById = new Map<string, number>();
  RAW_TOWN_STREET_NODES.forEach((n, idx) => indexById.set(n.id, idx));
  return RAW_TOWN_STREET_NODES.map((n) => ({
    id: n.id,
    x: n.x,
    z: n.z,
    neighbors: n.adj.map((id) => indexById.get(id)!).filter((idx) => idx !== undefined),
  }));
})();

function wrapAngleRad(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

function smoothRotateYaw(
  currentYaw: number,
  targetYaw: number,
  dt: number,
  turnSpeed = 6.5
): number {
  const delta = wrapAngleRad(targetYaw - currentYaw);
  if (Math.abs(delta) <= 0.001 || dt <= 0) {
    return wrapAngleRad(currentYaw);
  }
  const factor = Math.min(1, Math.max(0, turnSpeed * dt));
  const maxTurnStep = Math.PI * 1.65 * dt;
  const step = Math.max(-maxTurnStep, Math.min(maxTurnStep, delta * factor));
  return wrapAngleRad(currentYaw + step);
}

function isTownPositionBlocked(
  res: TownResidentVisual,
  nextX: number,
  nextZ: number,
  townResidents: ReadonlyArray<TownResidentVisual>
): boolean {
  // Check other visible NPCs in the same town when closing distance (< 0.85m)
  for (const other of townResidents) {
    if (
      other === res ||
      other.townId !== res.townId ||
      !other.group.visible ||
      other.routineState === 'inside_house'
    ) {
      continue;
    }
    const curDist = Math.hypot(res.currentX - other.currentX, res.currentZ - other.currentZ);
    const nextDist = Math.hypot(nextX - other.currentX, nextZ - other.currentZ);
    if (nextDist < 0.85 && nextDist < curDist - 0.001) {
      return true;
    }
  }

  // Town-local static obstacle checks (skip if coordinates are world-space test mocks)
  if (Math.abs(nextX) > 36 || Math.abs(nextZ) > 36) {
    return false;
  }

  // Mirror Bridge canal water outside bridge decks
  if (res.townId === 'mirror_bridge' && Math.abs(nextX) < 1.48) {
    const onBridge = MIRROR_BRIDGE_Z_CENTERS.some((bz) => Math.abs(nextZ - bz) <= 2.65);
    if (!onBridge) {
      return true;
    }
  }

  // Plaza benches
  for (const bx of [-3.4, 3.4]) {
    if (Math.abs(nextX - bx) < 0.72 && Math.abs(nextZ + 1.6) < 1.12) {
      return true;
    }
  }

  // Entrance & plaza signposts (sized accurately so x = +2.05 avenue lane remains unobstructed)
  if (
    (Math.abs(nextX + 3.1) < 1.2 && Math.abs(nextZ + 30.5) < 0.65) ||
    (Math.abs(nextX - 3.1) < 0.65 && Math.abs(nextZ + 3.5) < 0.55)
  ) {
    return true;
  }

  // City blocks (allow proximity right at resident's own front doorway)
  if (Math.hypot(nextX - res.doorX, nextZ - res.doorZ) <= 1.25) {
    return false;
  }
  const blockPad = 0.36;
  for (const block of TOWN_BLOCK_SLOTS) {
    if (
      nextX > block.minX - blockPad &&
      nextX < block.maxX + blockPad &&
      nextZ > block.minZ - blockPad &&
      nextZ < block.maxZ + blockPad
    ) {
      return true;
    }
  }

  return false;
}

const EMPTY_RESIDENTS: ReadonlyArray<TownResidentVisual> = [];

export function isTownSegmentWalkable(
  res: TownResidentVisual,
  x0: number,
  z0: number,
  x1: number,
  z1: number
): boolean {
  const dist = Math.hypot(x1 - x0, z1 - z0);
  const steps = Math.max(2, Math.ceil(dist / 0.65));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const sx = x0 + (x1 - x0) * t;
    const sz = z0 + (z1 - z0) * t;
    if (isTownPositionBlocked(res, sx, sz, EMPTY_RESIDENTS)) {
      return false;
    }
  }
  return true;
}

function findNearestReachableStreetNode(
  res: TownResidentVisual,
  fromX: number,
  fromZ: number
): number {
  let bestClearIdx = -1;
  let bestClearDist = Infinity;
  let bestAnyIdx = 0;
  let bestAnyDist = Infinity;
  for (let i = 0; i < TOWN_STREET_NODES.length; i++) {
    const node = TOWN_STREET_NODES[i];
    const d = Math.hypot(node.x - fromX, node.z - fromZ);
    if (d < bestAnyDist) {
      bestAnyDist = d;
      bestAnyIdx = i;
    }
    if (d < bestClearDist && isTownSegmentWalkable(res, fromX, fromZ, node.x, node.z)) {
      bestClearDist = d;
      bestClearIdx = i;
    }
  }
  return bestClearIdx >= 0 ? bestClearIdx : bestAnyIdx;
}

function findStreetBfsNodes(startIdx: number, goalIdx: number): number[] {
  if (startIdx === goalIdx) return [goalIdx];
  const n = TOWN_STREET_NODES.length;
  const parent = new Int16Array(n).fill(-1);
  const visited = new Uint8Array(n);
  const queue: number[] = [startIdx];
  visited[startIdx] = 1;
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === goalIdx) break;
    const neighbors = TOWN_STREET_NODES[cur].neighbors;
    for (let i = 0; i < neighbors.length; i++) {
      const nxt = neighbors[i];
      if (!visited[nxt]) {
        visited[nxt] = 1;
        parent[nxt] = cur;
        queue.push(nxt);
      }
    }
  }
  if (!visited[goalIdx]) return [startIdx];
  const path: number[] = [];
  let trace = goalIdx;
  while (trace !== -1) {
    path.push(trace);
    if (trace === startIdx) break;
    trace = parent[trace];
  }
  path.reverse();
  return path;
}

function buildOffsetStreetWaypoint(
  res: TownResidentVisual,
  nodeIdx: number,
  laneOffset: number
): { x: number; z: number } {
  const node = TOWN_STREET_NODES[nodeIdx];
  if (laneOffset === 0) return { x: node.x, z: node.z };
  const ox = Math.max(-0.32, Math.min(0.32, laneOffset));
  const oz = Math.max(-0.3, Math.min(0.3, laneOffset * 0.75));
  const candX = node.x + ox;
  const candZ = node.z + oz;
  if (!isTownPositionBlocked(res, candX, candZ, EMPTY_RESIDENTS)) {
    return { x: candX, z: candZ };
  }
  return { x: node.x, z: node.z };
}

const TOWN_BASE_GROUND_Y: Record<TownId, number> = {
  mushroom_skylight: groundHeightAt(TOWN_CENTER_BY_ID.mushroom_skylight.x, TOWN_CENTER_BY_ID.mushroom_skylight.z),
  mirror_bridge: groundHeightAt(TOWN_CENTER_BY_ID.mirror_bridge.x, TOWN_CENTER_BY_ID.mirror_bridge.z),
  willow_root: groundHeightAt(TOWN_CENTER_BY_ID.willow_root.x, TOWN_CENTER_BY_ID.willow_root.z),
};

export function sampleTownNpcSurfaceY(
  res: Pick<TownResidentVisual, 'townId' | 'baseY' | 'routineState'>,
  localX: number,
  localZ: number
): number {
  const safeX = Number.isFinite(localX) ? localX : 0;
  const safeZ = Number.isFinite(localZ) ? localZ : 0;
  const baseStreetY = Number.isFinite(res.baseY) ? res.baseY : 0.038;

  // Town centers are flat within r <= 35m; only sample terrain heightfield when approaching outer edges
  let terrainDeltaY = 0;
  if (safeX * safeX + safeZ * safeZ >= 34 * 34) {
    const center = TOWN_CENTER_BY_ID[res.townId];
    terrainDeltaY = groundHeightAt(center.x + safeX, center.z + safeZ) - TOWN_BASE_GROUND_Y[res.townId];
  }

  let deckY = baseStreetY;
  if (res.townId === 'mirror_bridge' && Math.abs(safeX) <= 2.75) {
    for (let i = 0; i < MIRROR_BRIDGE_Z_CENTERS.length; i++) {
      const bz = MIRROR_BRIDGE_Z_CENTERS[i];
      if (Math.abs(safeZ - bz) <= 2.95) {
        // Wooden canal bridge decks sit at y = 0.23m (box center 0.12 + height/2 0.11); ease smoothly across bridge ends
        const edgeBlend = Math.min(1, Math.max(0, (2.75 - Math.abs(safeX)) / 0.42));
        deckY = Math.max(deckY, baseStreetY + (0.23 - baseStreetY) * edgeBlend);
        break;
      }
    }
  }

  return terrainDeltaY + deckY;
}

function assignFallbackStreetPatrol(res: TownResidentVisual, elapsed: number): void {
  const startIdx = findNearestReachableStreetNode(res, res.currentX, res.currentZ);
  const startNode = TOWN_STREET_NODES[startIdx];
  const neighbors = startNode.neighbors;
  if (neighbors.length === 0) {
    res.waypoints = [{ x: startNode.x, z: startNode.z }];
    res.waypointIndex = 0;
  } else {
    const pickSeed = Math.abs(Math.floor((elapsed * 7.3 + res.phase * 17.9) * 13));
    const nIdx = neighbors[pickSeed % neighbors.length];
    const neighbor = TOWN_STREET_NODES[nIdx];
    const subNeighbors = neighbor.neighbors.filter((idx) => idx !== startIdx);
    const secondIdx =
      subNeighbors.length > 0 ? subNeighbors[pickSeed % subNeighbors.length] : startIdx;
    const secondNode = TOWN_STREET_NODES[secondIdx];
    const loop: Array<{ x: number; z: number }> = [];
    if (Math.hypot(startNode.x - res.currentX, startNode.z - res.currentZ) >= NPC_ARRIVAL_TOLERANCE) {
      loop.push({ x: startNode.x, z: startNode.z });
    }
    loop.push({ x: neighbor.x, z: neighbor.z });
    if (secondIdx !== nIdx) {
      loop.push({ x: secondNode.x, z: secondNode.z });
    }
    res.waypoints = loop;
    res.waypointIndex = 0;
  }
  res.progressAnchorX = res.currentX;
  res.progressAnchorZ = res.currentZ;
  res.progressStuckTimer = 0;
}

function assignNextRandomStreetPath(
  res: TownResidentVisual,
  elapsed: number,
  avoidPos?: { x: number; z: number }
): void {
  const startIdx = findNearestReachableStreetNode(res, res.currentX, res.currentZ);
  const laneRaw = Math.sin(res.phase * 3.71 + 0.5) * 0.3;
  const seedVal = Math.abs(
    Math.floor((elapsed * 13.7 + res.phase * 29.3 + res.waypointIndex * 7.1) * 101)
  );

  // Pick a distant street node (>= 8m away and clear of optional blocked target)
  const candidates: number[] = [];
  for (let i = 0; i < TOWN_STREET_NODES.length; i++) {
    if (i === startIdx) continue;
    const node = TOWN_STREET_NODES[i];
    const distFromCur = Math.hypot(node.x - res.currentX, node.z - res.currentZ);
    if (distFromCur < 8.5) continue;
    if (avoidPos && Math.hypot(node.x - avoidPos.x, node.z - avoidPos.z) < 3.0) continue;
    candidates.push(i);
  }
  const goalIdx =
    candidates.length > 0
      ? candidates[seedVal % candidates.length]
      : (startIdx + 5) % TOWN_STREET_NODES.length;

  const nodePath = findStreetBfsNodes(startIdx, goalIdx);
  const built: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < nodePath.length; i++) {
    const wp = buildOffsetStreetWaypoint(res, nodePath[i], laneRaw);
    if (
      i === 0 &&
      Math.hypot(wp.x - res.currentX, wp.z - res.currentZ) < NPC_ARRIVAL_TOLERANCE &&
      nodePath.length > 1
    ) {
      continue;
    }
    const prevX = built.length > 0 ? built[built.length - 1].x : res.currentX;
    const prevZ = built.length > 0 ? built[built.length - 1].z : res.currentZ;
    if (isTownSegmentWalkable(res, prevX, prevZ, wp.x, wp.z)) {
      built.push(wp);
    } else {
      const exact = TOWN_STREET_NODES[nodePath[i]];
      built.push({ x: exact.x, z: exact.z });
    }
  }
  if (built.length === 0) {
    assignFallbackStreetPatrol(res, elapsed);
    return;
  }
  res.waypoints = built;
  res.waypointIndex = 0;
  res.progressAnchorX = res.currentX;
  res.progressAnchorZ = res.currentZ;
  res.progressStuckTimer = 0;
}

function assignReturnHomeStreetPath(res: TownResidentVisual): void {
  const startIdx = findNearestReachableStreetNode(res, res.currentX, res.currentZ);
  const homeSidewalkIdx = findNearestReachableStreetNode(res, res.sidewalkX, res.sidewalkZ);
  const nodePath = findStreetBfsNodes(startIdx, homeSidewalkIdx);
  const built: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < nodePath.length; i++) {
    const node = TOWN_STREET_NODES[nodePath[i]];
    if (Math.hypot(node.x - res.currentX, node.z - res.currentZ) < NPC_ARRIVAL_TOLERANCE) {
      continue;
    }
    built.push({ x: node.x, z: node.z });
  }
  built.push({ x: res.sidewalkX, z: res.sidewalkZ });
  res.waypoints = built;
  res.waypointIndex = 0;
  res.progressAnchorX = res.currentX;
  res.progressAnchorZ = res.currentZ;
  res.progressStuckTimer = 0;
}

type MoveStepResult = 'arrived' | 'moved' | 'blocked';

const SLIDE_ANGLE_MAGNITUDES = [0.52, 1.05, 1.52, 1.72] as const;

function moveTowardPoint(
  res: TownResidentVisual,
  tx: number,
  tz: number,
  maxDist: number,
  dt: number,
  townResidents?: ReadonlyArray<TownResidentVisual>,
  checkCollisions = false
): MoveStepResult {
  if (
    !Number.isFinite(tx) ||
    !Number.isFinite(tz) ||
    !Number.isFinite(res.currentX) ||
    !Number.isFinite(res.currentZ) ||
    !Number.isFinite(res.speed) ||
    res.speed <= 0
  ) {
    res.currentSpeed = 0;
    return 'blocked';
  }

  const dx = tx - res.currentX;
  const dz = tz - res.currentZ;
  const dist = Math.hypot(dx, dz);

  // Clear stopping deadzone (< 0.3m): zero velocity and switch to idle without changing yaw
  if (dist < NPC_ARRIVAL_TOLERANCE) {
    res.currentSpeed = 0;
    return 'arrived';
  }

  if (maxDist <= 0.0005) {
    res.currentSpeed = 0;
    return 'blocked';
  }

  const stepDist = Math.min(maxDist, dist);
  const inv = stepDist / dist;
  const nextX = res.currentX + dx * inv;
  const nextZ = res.currentZ + dz * inv;

  if (checkCollisions && townResidents && isTownPositionBlocked(res, nextX, nextZ, townResidents)) {
    // For real street-graph town residents, attempt smooth tangential / angular sliding around blockers
    if (res.useStreetGraph) {
      const baseYaw = Math.atan2(dx, dz);
      // Right-hand side pass first so head-on citizens steer cleanly past each other without oscillating
      const prefSign = Math.sin(res.phase * 5.3 + 0.7) >= -0.25 ? 1 : -1;
      for (let i = 0; i < SLIDE_ANGLE_MAGNITUDES.length; i++) {
        const mag = SLIDE_ANGLE_MAGNITUDES[i];
        for (let s = 0; s < 2; s++) {
          const sign = s === 0 ? prefSign : -prefSign;
          const candYaw = baseYaw + mag * sign;
          const slideDist = stepDist * (mag > 1.0 ? 0.78 : 0.94);
          const candX = res.currentX + Math.sin(candYaw) * slideDist;
          const candZ = res.currentZ + Math.cos(candYaw) * slideDist;
          if (!isTownPositionBlocked(res, candX, candZ, townResidents)) {
            res.currentX = candX;
            res.currentZ = candZ;
            res.currentSpeed = res.speed * (mag > 1.0 ? 0.8 : 0.92);
            res.group.rotation.y = smoothRotateYaw(res.group.rotation.y, candYaw, dt, 6.5);
            return 'moved';
          }
        }
      }
    }
    res.currentSpeed = 0;
    return 'blocked';
  }

  res.currentX = nextX;
  res.currentZ = nextZ;
  res.currentSpeed = res.speed;

  // Smoothly interpolate yaw ONLY while effectively walking (speed > 0)
  if (res.currentSpeed > 0 && stepDist > 0.0005) {
    const targetYaw = Math.atan2(dx, dz);
    res.group.rotation.y = smoothRotateYaw(res.group.rotation.y, targetYaw, dt, 6.5);
  }
  return 'moved';
}

function updateProgressStuckTracker(res: TownResidentVisual, prevX: number, prevZ: number, dt: number): number {
  if (res.progressAnchorX === undefined || res.progressAnchorZ === undefined) {
    res.progressAnchorX = prevX;
    res.progressAnchorZ = prevZ;
    res.progressStuckTimer = 0;
  }
  const progressDist = Math.hypot(
    res.currentX - res.progressAnchorX,
    res.currentZ - res.progressAnchorZ
  );
  if (progressDist >= 0.25) {
    res.progressAnchorX = res.currentX;
    res.progressAnchorZ = res.currentZ;
    res.progressStuckTimer = 0;
  } else {
    res.progressStuckTimer = (res.progressStuckTimer ?? 0) + dt;
  }
  return res.progressStuckTimer ?? 0;
}

const farTownDtAccum = new WeakMap<TownResidentVisual, number>();
const initializedFarPinnedSet = new WeakSet<TownResidentVisual>();
const FAR_TOWN_STEP_INTERVAL = 0.2;

export function updateTownVillagerRoutines(
  townResidents: ReadonlyArray<TownResidentVisual>,
  dt: number,
  elapsed: number,
  playerX?: number,
  playerZ?: number
): void {
  const baseClampedDt = Number.isFinite(dt) && dt > 0 ? Math.min(Math.max(dt, 0.001), 0.1) : 0.016;
  const nearTownDistSq = 78 * 78;
  for (const res of townResidents) {
    // Distance gate so far-away city villagers skip heavy bone updates and step AI at 5Hz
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
      res.currentSpeed = 0;
      if (nearTown && res.rig) {
        const y = sampleTownNpcSurfaceY(res, res.homeX, res.homeZ);
        res.group.position.set(res.homeX, y, res.homeZ);
        res.group.rotation.y = res.homeRotY;
        updateVillagerRigPose(res.rig, {
          dt: baseClampedDt,
          elapsed,
          phase: res.phase,
          moving: false,
          speed: 0,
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
      if (!nearTown && initializedFarPinnedSet.has(res)) {
        continue;
      }
      res.routineState = 'inside_house';
      res.doorStage = undefined;
      res.currentX = res.homeX;
      res.currentZ = res.homeZ;
      res.currentSpeed = 0;
      res.blockedTimer = 0;
      res.progressStuckTimer = 0;
      res.group.visible = true;
      res.group.position.set(
        res.homeX,
        sampleTownNpcSurfaceY(res, res.homeX, res.homeZ),
        res.homeZ
      );
      res.group.rotation.y = res.homeRotY;
      initializedFarPinnedSet.add(res);
      if (nearTown && res.rig) {
        updateVillagerRigPose(res.rig, {
          dt: baseClampedDt,
          elapsed,
          phase: res.phase,
          moving: false,
          speed: 0,
          npcX: res.homeX,
          npcZ: res.homeZ,
          npcYaw: res.homeRotY,
          playerX: localPlayerX,
          playerZ: localPlayerZ,
        });
      }
      continue;
    }

    let stepDt = baseClampedDt;
    if (!nearTown) {
      const accum = (farTownDtAccum.get(res) ?? 0) + baseClampedDt;
      if (accum < FAR_TOWN_STEP_INTERVAL) {
        farTownDtAccum.set(res, accum);
        continue;
      }
      stepDt = Math.min(0.25, accum);
      farTownDtAccum.set(res, 0);
    } else if (farTownDtAccum.has(res)) {
      farTownDtAccum.delete(res);
    }

    if (res.routineState === 'inside_house') {
      res.group.visible = res.role === 'recipient';
      res.doorStage = undefined;
      res.currentX = res.homeX;
      res.currentZ = res.homeZ;
      res.currentSpeed = 0;
      res.blockedTimer = 0;
      res.progressStuckTimer = 0;
      if (nearTown || res.group.visible) {
        res.group.position.set(
          res.homeX,
          sampleTownNpcSurfaceY(res, res.homeX, res.homeZ),
          res.homeZ
        );
        res.group.rotation.y = res.homeRotY;
      } else {
        res.group.position.x = res.homeX;
        res.group.position.z = res.homeZ;
      }
      if (nearTown && res.rig && res.group.visible) {
        updateVillagerRigPose(res.rig, {
          dt: stepDt,
          elapsed,
          phase: res.phase,
          moving: false,
          speed: 0,
          npcX: res.homeX,
          npcZ: res.homeZ,
          npcYaw: res.homeRotY,
          playerX: localPlayerX,
          playerZ: localPlayerZ,
        });
      }
      res.stateTimer -= stepDt;
      if (res.stateTimer <= 0) {
        res.routineState = 'exiting';
        res.doorStage = 'to_door';
        res.progressAnchorX = res.currentX;
        res.progressAnchorZ = res.currentZ;
        res.progressStuckTimer = 0;
        res.group.visible = true;
      }
      continue;
    }

    let isMovingNow = false;

    if (res.routineState === 'exiting') {
      res.group.visible = true;
      const prevX = res.currentX;
      const prevZ = res.currentZ;
      if (res.doorStage !== 'to_dest') {
        const step = moveTowardPoint(res, res.doorX, res.doorZ, res.speed * stepDt, stepDt);
        isMovingNow = step === 'moved';
        if (step === 'arrived') {
          res.doorStage = 'to_dest';
        }
      }
      if (res.doorStage === 'to_dest') {
        const step = moveTowardPoint(
          res,
          res.sidewalkX,
          res.sidewalkZ,
          res.speed * stepDt,
          stepDt
        );
        isMovingNow = step === 'moved';
        if (step === 'arrived') {
          res.currentSpeed = 0;
          res.doorStage = undefined;
          res.routineState = 'walking_street';
          res.blockedTimer = 0;
          res.progressStuckTimer = 0;
          res.stateTimer = 18 + (Math.abs(res.phase) % 8);
          if (res.useStreetGraph) {
            assignNextRandomStreetPath(res, elapsed);
          } else {
            res.waypointIndex = 0;
          }
        }
      }
      if (res.routineState === 'exiting') {
        const stuckT = updateProgressStuckTracker(res, prevX, prevZ, stepDt);
        if (stuckT >= 2.0) {
          res.currentX = res.sidewalkX;
          res.currentZ = res.sidewalkZ;
          res.doorStage = undefined;
          res.routineState = 'walking_street';
          res.blockedTimer = 0;
          res.progressStuckTimer = 0;
          res.stateTimer = 18 + (Math.abs(res.phase) % 8);
          if (res.useStreetGraph) {
            assignNextRandomStreetPath(res, elapsed);
          } else {
            res.waypointIndex = 0;
          }
        }
      }
    } else if (res.routineState === 'walking_street') {
      res.group.visible = true;
      res.stateTimer -= stepDt;
      if (res.useStreetGraph && res.waypoints.length === 0) {
        assignNextRandomStreetPath(res, elapsed);
      }
      const wpCount = Math.max(1, res.waypoints.length);
      const wp = res.waypoints[res.waypointIndex % wpCount];
      if (!wp || !Number.isFinite(wp.x) || !Number.isFinite(wp.z)) {
        res.currentSpeed = 0;
        isMovingNow = false;
        res.routineState = 'plaza_pause';
        res.stateTimer = 1.8;
      } else {
        const prevX = res.currentX;
        const prevZ = res.currentZ;
        const step = moveTowardPoint(
          res,
          wp.x,
          wp.z,
          res.speed * stepDt,
          stepDt,
          townResidents,
          true
        );
        const actualMove = Math.hypot(res.currentX - prevX, res.currentZ - prevZ);
        const stuckT = updateProgressStuckTracker(res, prevX, prevZ, stepDt);

        if (step === 'arrived') {
          res.currentSpeed = 0;
          isMovingNow = false;
          res.blockedTimer = 0;
          const atFinalHop = res.useStreetGraph && res.waypointIndex >= wpCount - 1;
          if (res.stateTimer <= 0) {
            res.routineState = 'returning_home';
            if (res.useStreetGraph) {
              assignReturnHomeStreetPath(res);
            }
          } else if (wpCount === 1 || atFinalHop || (!res.useStreetGraph && res.waypointIndex % 3 === 1)) {
            res.routineState = 'plaza_pause';
            res.stateTimer = Math.max(1.6, 2.8 - (Math.abs(res.phase) % 1.2));
          } else {
            res.waypointIndex = (res.waypointIndex + 1) % wpCount;
          }
        } else if (step === 'blocked' || stuckT >= 1.65) {
          res.currentSpeed = 0;
          isMovingNow = false;
          res.blockedTimer = (res.blockedTimer ?? 0) + stepDt;
          const waitLimit = 0.85 + (Math.abs(res.phase) % 0.65);
          if (res.blockedTimer >= waitLimit || stuckT >= 1.65) {
            res.blockedTimer = 0;
            res.progressStuckTimer = 0;
            if (res.useStreetGraph) {
              assignNextRandomStreetPath(res, elapsed, wp);
              const nextWp = res.waypoints[0];
              if (
                !nextWp ||
                Math.hypot(nextWp.x - wp.x, nextWp.z - wp.z) < 0.5 ||
                isTownPositionBlocked(res, nextWp.x, nextWp.z, townResidents)
              ) {
                assignFallbackStreetPatrol(res, elapsed);
              }
            } else {
              res.waypointIndex = (res.waypointIndex + 1) % wpCount;
              res.routineState = 'plaza_pause';
              res.stateTimer = 1.35;
            }
          }
        } else {
          res.blockedTimer = 0;
          isMovingNow = (res.currentSpeed ?? 0) > 0 && actualMove > 0.0005;
        }
      }
    } else if (res.routineState === 'plaza_pause') {
      res.group.visible = true;
      res.currentSpeed = 0;
      isMovingNow = false;
      res.stateTimer -= stepDt;
      res.blockedTimer = 0;
      res.progressAnchorX = res.currentX;
      res.progressAnchorZ = res.currentZ;
      res.progressStuckTimer = 0;
      // Keep body yaw steady while idle; head gaze is smoothly animated in updateVillagerRigPose
      if (res.stateTimer <= 0) {
        if (res.useStreetGraph) {
          const wp = res.waypoints[res.waypointIndex];
          const atEndOrMissing =
            !wp ||
            res.waypointIndex >= res.waypoints.length - 1 ||
            !isTownSegmentWalkable(res, res.currentX, res.currentZ, wp.x, wp.z);
          if (atEndOrMissing) {
            assignNextRandomStreetPath(res, elapsed);
          }
        } else {
          res.waypointIndex = (res.waypointIndex + 1) % Math.max(1, res.waypoints.length);
        }
        res.routineState = 'walking_street';
        res.stateTimer = 16 + (Math.abs(res.phase) % 8);
      }
    } else if (res.routineState === 'returning_home') {
      res.group.visible = true;
      const targetWp =
        res.useStreetGraph && res.waypoints.length > 0
          ? res.waypoints[Math.min(res.waypointIndex, res.waypoints.length - 1)]
          : { x: res.sidewalkX, z: res.sidewalkZ };
      const prevX = res.currentX;
      const prevZ = res.currentZ;
      const step = moveTowardPoint(
        res,
        targetWp.x,
        targetWp.z,
        res.speed * stepDt,
        stepDt,
        townResidents,
        true
      );
      const actualMove = Math.hypot(res.currentX - prevX, res.currentZ - prevZ);
      const stuckT = updateProgressStuckTracker(res, prevX, prevZ, stepDt);

      if (step === 'arrived') {
        res.currentSpeed = 0;
        isMovingNow = false;
        res.blockedTimer = 0;
        res.progressStuckTimer = 0;
        if (res.useStreetGraph && res.waypointIndex < res.waypoints.length - 1) {
          res.waypointIndex++;
        } else {
          res.routineState = 'entering';
          res.doorStage = 'to_door';
        }
      } else if (step === 'blocked' || stuckT >= 1.65) {
        res.currentSpeed = 0;
        isMovingNow = false;
        res.blockedTimer = (res.blockedTimer ?? 0) + stepDt;
        if (res.blockedTimer >= 0.9 || stuckT >= 1.65) {
          res.blockedTimer = 0;
          res.progressStuckTimer = 0;
          const distSidewalk = Math.hypot(res.currentX - res.sidewalkX, res.currentZ - res.sidewalkZ);
          if (
            distSidewalk <= 3.2 &&
            isTownSegmentWalkable(res, res.currentX, res.currentZ, res.sidewalkX, res.sidewalkZ)
          ) {
            res.routineState = 'entering';
            res.doorStage = 'to_door';
          } else if (res.useStreetGraph) {
            assignNextRandomStreetPath(res, elapsed, targetWp);
            res.routineState = 'walking_street';
            res.stateTimer = 10 + (Math.abs(res.phase) % 6);
          } else {
            res.waypointIndex = (res.waypointIndex + 1) % Math.max(1, res.waypoints.length);
            res.routineState = 'plaza_pause';
            res.stateTimer = 1.5;
          }
        }
      } else {
        if (actualMove >= 0.005) {
          res.blockedTimer = 0;
        }
        isMovingNow = (res.currentSpeed ?? 0) > 0 && actualMove > 0.0005;
      }
    } else if (res.routineState === 'entering') {
      res.group.visible = true;
      const prevX = res.currentX;
      const prevZ = res.currentZ;
      if (res.doorStage !== 'to_dest') {
        const step = moveTowardPoint(res, res.doorX, res.doorZ, res.speed * stepDt, stepDt);
        isMovingNow = step === 'moved';
        if (step === 'arrived') {
          res.doorStage = 'to_dest';
        }
      }
      if (res.doorStage === 'to_dest') {
        const step = moveTowardPoint(res, res.homeX, res.homeZ, res.speed * stepDt, stepDt);
        isMovingNow = step === 'moved';
        if (step === 'arrived') {
          res.currentSpeed = 0;
          isMovingNow = false;
          res.doorStage = undefined;
          res.routineState = 'inside_house';
          res.blockedTimer = 0;
          res.progressStuckTimer = 0;
          res.stateTimer = 4.5 + (Math.abs(res.phase) % 3.5);
          res.group.visible = res.role === 'recipient';
        }
      }
      if (res.routineState === 'entering') {
        const stuckT = updateProgressStuckTracker(res, prevX, prevZ, stepDt);
        if (stuckT >= 2.2) {
          res.currentSpeed = 0;
          isMovingNow = false;
          res.currentX = res.homeX;
          res.currentZ = res.homeZ;
          res.doorStage = undefined;
          res.routineState = 'inside_house';
          res.blockedTimer = 0;
          res.progressStuckTimer = 0;
          res.stateTimer = 4.5 + (Math.abs(res.phase) % 3.5);
          res.group.visible = res.role === 'recipient';
        }
      }
    }

    const groundY = sampleTownNpcSurfaceY(res, res.currentX, res.currentZ);
    res.group.position.set(res.currentX, groundY, res.currentZ);
    if (nearTown && res.rig) {
      updateVillagerRigPose(res.rig, {
        dt: stepDt,
        elapsed,
        phase: res.phase,
        moving: isMovingNow,
        speed: isMovingNow ? res.currentSpeed ?? res.speed : 0,
        npcX: res.currentX,
        npcZ: res.currentZ,
        npcYaw: res.group.rotation.y,
        playerX: localPlayerX,
        playerZ: localPlayerZ,
      });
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
  // Remove any stale villager groups and town groups from root before instantiating so reloads never duplicate models
  const staleObjects: THREE.Object3D[] = [];
  root.traverse((obj) => {
    if (obj !== root && (obj.userData?.villagerTownId || obj.userData?.isTownGroup)) {
      staleObjects.push(obj);
    }
  });
  for (const stale of staleObjects) {
    stale.parent?.remove(stale);
  }

  const townGroups = new Map<TownId, THREE.Group>();
  const townGroundSurfaceSet = new Set<THREE.Object3D>();
  const addTownGroundTarget = (obj: THREE.Object3D) => {
    townGroundSurfaceSet.add(obj);
    groundSurfaceTargets?.push(obj);
  };
  const deliveryVisuals = new Map<string, { beacon: THREE.Mesh; parcel: THREE.Object3D }>();
  const npcGroups: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  npcGroups.length = 0;
  const townResidents: TownResidentVisual[] = [];
  townResidents.length = 0;
  const spawnedResidentKeys = new Set<string>();
  spawnedResidentKeys.clear();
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

  // Node-safe shared radial glow texture for giant mushroom halos, waterfall mist & town spores
  const makeTownGlowTex = (): THREE.Texture | null => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.42, 'rgba(255,255,255,0.42)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    textures.push(tex);
    return tex;
  };
  const sharedTownGlowTex = makeTownGlowTex();

  // Animated environmental collections (populated per town, updated with distance culling)
  const mushroomCapGlowSprites: Array<{ sprite: THREE.Sprite; baseOpacity: number; phase: number }> = [];
  let mushroomSporesPoints: THREE.Points | null = null;
  let mushroomSporeAnchors: Float32Array | null = null;
  let mushroomSporePositions: Float32Array | null = null;
  const waterfallStreamMeshes: Array<{
    mesh: THREE.Mesh;
    baseY: number;
    baseScaleY: number;
    phase: number;
  }> = [];
  const waterfallFoamSprites: Array<{
    sprite: THREE.Sprite;
    baseY: number;
    baseScale: number;
    phase: number;
  }> = [];
  const willowCurtains: Array<{ group: THREE.Group; baseRotZ: number; phase: number }> = [];
  const willowCritters: Array<{
    group: THREE.Group;
    head: THREE.Object3D;
    baseY: number;
    baseRotY: number;
    kind: 'rabbit' | 'fox' | 'owl' | 'squirrel';
    phase: number;
  }> = [];
  let amanitaCauldronBrew: THREE.Mesh | null = null;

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
    if (typeof document === 'undefined') {
      return mats.makeMat({ color: 0x3d2817 });
    }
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
    if (typeof document === 'undefined') {
      return mats.makeMat({ color: 0x1b1008 });
    }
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

    // Shopkeeper NPC standing inside behind the counter (deduplicated per town/role/id)
    const keeperId = SHOPKEEPER_BESTIARY_ID_BY_SHOP[shop.id];
    const keeperDedupKey = `${shop.townId}:shopkeeper:${keeperId}`;
    if (!spawnedResidentKeys.has(keeperDedupKey)) {
      spawnedResidentKeys.add(keeperDedupKey);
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
    }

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
    townGroup.userData.isTownGroup = meta.id;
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

    const buildStreetLoop = buildTownStreetWaypoints;

    spots.forEach((spot, spotIdx) => {
      const phase = cx * 0.09 + spotIdx * 1.15;
      const villagerId = spot.bestiaryResidentId ?? `res_${spot.spotId}`;
      const recipientDedupKey = `${meta.id}:recipient:${villagerId}`;
      const houseLayout = getDeliveryHouseLayout(spot);
      const side: 'west' | 'east' = spot.porchX < 0 ? 'west' : 'east';
      const laneOffset = ((spotIdx % 3) - 1) * 0.45;
      const sidewalkX =
        houseLayout.facing === 'east'
          ? houseLayout.doorX + 2.0
          : houseLayout.facing === 'west'
          ? houseLayout.doorX - 2.0
          : houseLayout.doorX;
      const sidewalkZ = houseLayout.facing === 'south' ? houseLayout.doorZ - 2.2 : houseLayout.doorZ;
      const interactId = `delivery-${spot.spotId}`;

      if (!spawnedResidentKeys.has(recipientDedupKey)) {
        spawnedResidentKeys.add(recipientDedupKey);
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

        const recipientRes: TownResidentVisual = {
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
          waypoints: buildStreetLoop(side, spotIdx * 2, laneOffset),
          waypointIndex: 0,
          speed: 1.55 + (spotIdx % 3) * 0.14,
          group: villager,
          rig: villagerRig,
          baseY: 0.055,
          phase,
          homeX: spot.porchX,
          homeZ: spot.porchZ,
          homeRotY: spot.rotY,
          useStreetGraph: true,
        };
        townResidents.push(recipientRes);

        const villagerHitProxy = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.95, 1.9, 0.95)),
          hitProxyMat
        );
        villagerHitProxy.position.y = 0.95;
        villager.add(villagerHitProxy);
        tagInteractable(villager, interactId);
        interactableTargets.push(villager);
      }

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

    // Ambient neighborhood townsfolk with active street/house routines (non-overlapping lanes & routes)
    const ambientHats = [0x9bd6a4, 0x8db6ff, 0xf5c87a, 0xd8a6ff, 0x7ee3d2, 0xf2a79b];
    NEIGHBORHOOD_HOUSE_DOORS.slice(0, 6).forEach((door, ambIdx) => {
      const phase = cx * 0.13 + ambIdx * 1.47;
      const townfolkId = `townsfolk_${meta.id}_${door.houseNumber}`;
      const townfolkDedupKey = `${meta.id}:townsfolk:${townfolkId}`;
      if (spawnedResidentKeys.has(townfolkDedupKey)) return;
      spawnedResidentKeys.add(townfolkDedupKey);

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
      const startNodeIndices = [1, 4, 15, 21, 27, 29];
      const spawnNode = TOWN_STREET_NODES[startNodeIndices[ambIdx % startNodeIndices.length]];
      const startsOutside = ambIdx % 2 === 0;
      const initX = startsOutside ? spawnNode.x : door.doorX;
      const initZ = startsOutside ? spawnNode.z : door.doorZ;
      const townfolkRes: TownResidentVisual = {
        id: townfolkId,
        townId: meta.id,
        name: `Morador da Casa Nº ${door.houseNumber}`,
        role: 'townsfolk',
        houseNumber: door.houseNumber,
        pinnedInside: false,
        routineState: startsOutside ? 'walking_street' : 'inside_house',
        stateTimer: startsOutside ? 14 + ambIdx * 2 : 3.5 + ambIdx * 1.8,
        currentX: initX,
        currentZ: initZ,
        doorX: door.doorX,
        doorZ: door.doorZ,
        sidewalkX: door.sidewalkX,
        sidewalkZ: door.sidewalkZ,
        waypoints: [],
        waypointIndex: 0,
        speed: 1.45 + (ambIdx % 3) * 0.16,
        group: villager,
        rig: villagerRig,
        baseY: 0.038,
        phase,
        homeX: door.doorX,
        homeZ: door.doorZ,
        homeRotY: door.rotY,
        useStreetGraph: true,
      };
      if (startsOutside) {
        assignNextRandomStreetPath(townfolkRes, ambIdx * 1.7);
      }
      const nextWp = townfolkRes.waypoints[0] ?? { x: door.sidewalkX, z: door.sidewalkZ };
      const initYaw = startsOutside ? Math.atan2(nextWp.x - initX, nextWp.z - initZ) : door.rotY;
      villager.position.set(initX, 0.038, initZ);
      villager.rotation.y = initYaw;
      villager.visible = startsOutside;
      townGroup.add(villager);
      townResidents.push(townfolkRes);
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

    // 9. Town-Specific Environmental Storytelling Landmarks & Props
    if (meta.id === 'mushroom_skylight') {
      // A) Giant bioluminescent mushrooms taller than houses arching over town like a glowing roof
      const giantStemMat = mats.makeMat({ color: 0xc2b69d, map: mats.mushroomStemMat.map });
      const giantCapPalette = [
        { color: 0x3de8db, emissive: 0x16807c, gill: 0x7ef7eb, light: 0x4ef5ea },
        { color: 0x8e62f5, emissive: 0x3b1f82, gill: 0xc2a2ff, light: 0xa474ff },
        { color: 0xf09f42, emissive: 0x7d3f0d, gill: 0xffcf86, light: 0xffb357 },
      ];
      const validMushSpecs = CLARABOIA_GIANT_MUSHROOM_SPECS.filter((m, idx) =>
        evaluateGiantMushroomClearance(m, 0.92 + (idx % 3) * 0.14).clear
      );

      validMushSpecs.forEach((m, idx) => {
        const pal = giantCapPalette[m.pal % giantCapPalette.length];
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(m.bx, -0.35, m.bz),
          new THREE.Vector3((m.bx * 2 + m.cx) / 3, m.h * 0.42, (m.bz * 2 + m.cz) / 3),
          new THREE.Vector3((m.bx + m.cx * 2) / 3, m.h * 0.82, (m.bz + m.cz * 2) / 3),
          new THREE.Vector3(m.cx, m.h, m.cz),
        ]);
        const stemGeo = trackGeo(new THREE.TubeGeometry(curve, 10, 0.92 + (idx % 3) * 0.14, 7, false));
        const stemMesh = new THREE.Mesh(stemGeo, giantStemMat);
        townGroup.add(stemMesh);

        // Bulging mycelial root base
        const baseBulb = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.75, 0)), giantStemMat);
        baseBulb.scale.set(1.15, 0.72, 1.15);
        baseBulb.position.set(m.bx, 0.55, m.bz);
        townGroup.add(baseBulb);

        // Arched glowing mushroom cap forming a natural skylight roof above houses
        const capMat = mats.makeMat({
          color: pal.color,
          emissive: pal.emissive,
          emissiveIntensity: 0.95,
        });
        const gillMat = mats.makeMat({
          color: pal.gill,
          emissive: pal.emissive,
          emissiveIntensity: 1.2,
        });
        const capGroup = new THREE.Group();
        capGroup.position.set(m.cx, m.h - 0.15, m.cz);
        capGroup.rotation.set(
          Math.sin(idx * 1.3) * 0.08,
          idx * 0.65,
          Math.cos(idx * 1.7) * 0.08
        );
        const capDome = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(m.r, m.r * 0.44, 11)),
          capMat
        );
        capDome.position.y = m.r * 0.18;
        const capBrim = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(m.r * 0.86, m.r * 1.03, m.r * 0.16, 11)),
          capMat
        );
        capBrim.position.y = 0.02;
        const gillDisc = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(m.r * 0.94, m.r * 0.82, 0.14, 11)),
          gillMat
        );
        gillDisc.position.y = -0.14;
        capGroup.add(capDome, capBrim, gillDisc);

        // Luminescent spots dotted over giant cap
        const spotMat = mats.makeMat({
          color: 0xf4fcff,
          emissive: pal.light,
          emissiveIntensity: 1.4,
        });
        for (let s = 0; s < 5; s++) {
          const ang = (s / 5) * Math.PI * 2 + idx * 0.4;
          const sr = m.r * (0.42 + (s % 2) * 0.24);
          const spot = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.45, 0)), spotMat);
          spot.scale.set(1.2, 0.45, 1.2);
          spot.position.set(Math.cos(ang) * sr, m.r * 0.22 - (s % 2) * 0.45, Math.sin(ang) * sr);
          capGroup.add(spot);
        }
        townGroup.add(capGroup);

        if (sharedTownGlowTex) {
          const haloMat = _trackMat(
            new THREE.SpriteMaterial({
              map: sharedTownGlowTex,
              color: pal.light,
              transparent: true,
              opacity: 0.46,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          const halo = new THREE.Sprite(haloMat);
          halo.position.set(m.cx, m.h - 0.8, m.cz);
          halo.scale.set(m.r * 2.35, m.r * 1.45, 1);
          halo.userData.noMerge = true;
          townGroup.add(halo);
          mushroomCapGlowSprites.push({ sprite: halo, baseOpacity: 0.44, phase: idx * 0.9 });
        }
      });

      // Soft canopy PointLights bathing Clarabóia in cyan/violet glow
      const canopyLightA = new THREE.PointLight(0x4ef5ea, 3.8, 52, 1.15);
      canopyLightA.position.set(-10, 12.2, -6);
      const canopyLightB = new THREE.PointLight(0xa474ff, 3.8, 52, 1.15);
      canopyLightB.position.set(10, 12.5, 12);
      townGroup.add(canopyLightA, canopyLightB);
      ambientLights.push(canopyLightA, canopyLightB);

      // B) Mestra Amanita's Apothecary Workshop (local z = 36.4, facing South -Z down Central Ave)
      const wsGroup = new THREE.Group();
      wsGroup.position.set(AMANITA_WORKSHOP_LOCAL.centerX, 0, AMANITA_WORKSHOP_LOCAL.centerZ);
      const wsW = AMANITA_WORKSHOP_LOCAL.width;
      const wsD = AMANITA_WORKSHOP_LOCAL.depth;
      const wsH = AMANITA_WORKSHOP_LOCAL.wallHeight;
      const wsFloor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(wsW + 0.6, 0.16, wsD + 0.8)),
        mats.wetStoneMat
      );
      wsFloor.position.set(0, 0.08, 0);
      addTownGroundTarget(wsFloor);

      const wsWallMat = mats.makeMat({ color: 0x4c3323, map: mats.cabinWallMat.map });
      const wsBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wsW, wsH, 0.42)), wsWallMat);
      wsBackWall.position.set(0, wsH * 0.5, wsD * 0.5 - 0.21);
      const wsLeftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, wsH, wsD)), wsWallMat);
      wsLeftWall.position.set(-wsW * 0.5 + 0.21, wsH * 0.5, 0);
      const wsRightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, wsH, wsD)), wsWallMat);
      wsRightWall.position.set(wsW * 0.5 - 0.21, wsH * 0.5, 0);

      // Front timber posts framing the wide open workshop archway
      const pillarGeo = trackGeo(new THREE.BoxGeometry(0.44, wsH, 0.44));
      const pFL = new THREE.Mesh(pillarGeo, mats.barkMat);
      pFL.position.set(-wsW * 0.5 + 0.24, wsH * 0.5, -wsD * 0.5 + 0.24);
      const pFR = new THREE.Mesh(pillarGeo, mats.barkMat);
      pFR.position.set(wsW * 0.5 - 0.24, wsH * 0.5, -wsD * 0.5 + 0.24);
      const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wsW, 0.48, 0.46)), mats.barkMat);
      lintel.position.set(0, wsH - 0.2, -wsD * 0.5 + 0.24);
      const wsRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(wsW * 0.68, 2.35, 6)),
        mats.mushroomCapPurpleMat
      );
      wsRoof.position.set(0, wsH + 1.1, 0);
      wsRoof.rotation.y = Math.PI / 6;
      wsGroup.add(wsFloor, wsBackWall, wsLeftWall, wsRightWall, pFL, pFR, lintel, wsRoof);

      // Large iron/copper brewing cauldron at center-left (-1.6, 0, 0.3)
      const ironMat = mats.makeMat({ color: 0x25272e });
      const wsCauldron = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.86, 10, 8)),
        ironMat
      );
      wsCauldron.scale.set(1.05, 0.85, 1.05);
      wsCauldron.position.set(-1.6, 0.72, 0.3);
      const wsCauldronRim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.68, 0.08, 6, 10)),
        mats.brassMat
      );
      wsCauldronRim.rotation.x = Math.PI / 2;
      wsCauldronRim.position.set(-1.6, 1.18, 0.3);
      const wsBrewMat = mats.makeMat({
        color: 0x54f0d8,
        emissive: 0x1ea89a,
        emissiveIntensity: 1.45,
      });
      const wsBrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.64, 0.64, 0.08, 10)), wsBrewMat);
      wsBrew.position.set(-1.6, 1.15, 0.3);
      wsBrew.userData.noMerge = true;
      amanitaCauldronBrew = wsBrew;
      const wsLadle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.035, 0.95, 5)), mats.cabinWallMat);
      wsLadle.position.set(-1.32, 1.42, 0.36);
      wsLadle.rotation.z = -0.38;
      wsGroup.add(wsCauldron, wsCauldronRim, wsBrew, wsLadle);

      // Shelves stocked with apothecary flasks along the back wall
      for (const sy of [1.15, 1.88, 2.55]) {
        const shelf = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(wsW - 1.6, 0.1, 0.56)),
          mats.cabinWallMat
        );
        shelf.position.set(0, sy, wsD * 0.5 - 0.68);
        wsGroup.add(shelf);
        for (let fx = -3.2; fx <= 3.2; fx += 0.68) {
          const flaskCols = [0x59f0db, 0xc37bff, 0xf5b858, 0x72c8ff, 0xf07898];
          const col = flaskCols[Math.abs(Math.round((fx + sy) * 3)) % flaskCols.length];
          const fMat = mats.makeMat({ color: col, emissive: col, emissiveIntensity: 0.48 });
          const flask = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 0.34, 6)),
            fMat
          );
          flask.position.set(fx, sy + 0.22, wsD * 0.5 - 0.68);
          const cork = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.08, 5)), mats.barkMat);
          cork.position.set(fx, sy + 0.41, wsD * 0.5 - 0.68);
          wsGroup.add(flask, cork);
        }
      }

      // Work counter with apothecary balance scale at center-right (+1.75, 0, +0.75)
      const wsCounter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.35, 0.96, 1.05)),
        wsWallMat
      );
      wsCounter.position.set(1.75, 0.48, 0.75);
      const wsScalePost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.52, 6)), mats.brassMat);
      wsScalePost.position.set(1.6, 1.22, 0.72);
      const wsScaleBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.03, 0.04)), mats.brassMat);
      wsScaleBeam.position.set(1.6, 1.46, 0.72);
      wsScaleBeam.rotation.z = 0.05;
      for (const sSide of [-0.27, 0.27]) {
        const pan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 0.03, 7)), mats.brassMat);
        pan.position.set(1.6 + sSide, 1.21, 0.72);
        wsGroup.add(pan);
      }
      wsGroup.add(wsCounter, wsScalePost, wsScaleBeam);

      // Plump burlap sacks overflowing with gnarled roots around counter & entrance
      const sackMat = mats.makeMat({ color: 0x9c7b52, map: mats.cabinWallMat.map });
      for (const [sx, sz] of [
        [3.35, 0.4],
        [3.25, -0.55],
        [-3.3, -1.2],
        [-2.75, -1.55],
      ] as Array<[number, number]>) {
        const sack = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.46, 0)), sackMat);
        sack.scale.set(1.0, 1.18, 0.92);
        sack.position.set(sx, 0.44, sz);
        wsGroup.add(sack);
        for (let r = 0; r < 2; r++) {
          const root = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.04, 0.07, 0.48, 5)),
            mats.willowRootMat
          );
          root.position.set(sx + (r === 0 ? -0.1 : 0.12), 0.92, sz);
          root.rotation.set(0.35 * (r + 1), r, (r === 0 ? -1 : 1) * 0.42);
          wsGroup.add(root);
        }
      }

      const wsLight = new THREE.PointLight(0x63f2dc, 3.2, 16, 1.3);
      wsLight.position.set(-0.5, 2.7, 0.2);
      wsGroup.add(wsLight);
      ambientLights.push(wsLight);
      townGroup.add(wsGroup);
    } else if (meta.id === 'mirror_bridge') {
      // A) Flanking calm reflective lakes, stone embankments, and outer arched wood/stone bridges
      for (const lake of MIRROR_BRIDGE_SIDE_LAKES) {
        const water = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(lake.width, lake.depth, 4, 8)),
          mats.darkMirrorWaterMat
        );
        water.rotation.x = -Math.PI / 2;
        water.position.set(lake.localX, lake.waterY, lake.localZ);
        townGroup.add(water);
        addTownGroundTarget(water);

        // Wet stone embankment walls framing each side lake
        const rimX = lake.localX < 0 ? lake.localX + lake.width * 0.5 : lake.localX - lake.width * 0.5;
        if (Math.abs(lake.localZ) < 12) {
          const rim = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.85, 0.55, lake.depth)),
            mats.wetStoneMat
          );
          rim.position.set(rimX, 0.05, lake.localZ);
          townGroup.add(rim);
        }
      }

      // West & East stone-and-timber arched bridges crossing over the side lakes at z = 0
      for (const bx of [-41.5, 41.5]) {
        const archDeck = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(15.2, 0.42, 4.6)),
          mats.cabinWallMat
        );
        archDeck.position.set(bx, 0.22, 0);
        const railN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 0.58, 0.28)), mats.wetStoneMat);
        railN.position.set(bx, 0.65, -2.15);
        const railS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 0.58, 0.28)), mats.wetStoneMat);
        railS.position.set(bx, 0.65, 2.15);
        townGroup.add(archDeck, railN, railS);
        addTownGroundTarget(archDeck);
      }

      // B) Giant rocky waterfalls taller than houses (13m-17.5m tall) feeding the lakes
      const fallSpecs: Array<{ x: number; z: number; rotY: number; h: number; w: number }> = [
        { x: -49.5, z: 0, rotY: Math.PI / 2, h: 15.6, w: 7.4 },
        { x: 49.5, z: 0, rotY: -Math.PI / 2, h: 16.2, w: 7.4 },
        { x: -20.5, z: 47.8, rotY: Math.PI, h: 14.8, w: 6.4 },
        { x: 20.5, z: 47.8, rotY: Math.PI, h: 15.0, w: 6.4 },
      ];
      const waterfallWaterMat = mats.makeMat({
        color: 0x73d8f2,
        emissive: 0x1d5d7a,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.84,
      });
      fallSpecs.forEach((wf, idx) => {
        const wfGroup = new THREE.Group();
        wfGroup.position.set(wf.x, 0, wf.z);
        wfGroup.rotation.y = wf.rotY;
        const cliffMain = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(wf.w * 0.56, wf.w * 0.82, wf.h, 7)),
          mats.wetStoneMat
        );
        cliffMain.position.set(0, wf.h * 0.5 - 0.3, -1.6);
        const cliffL = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(wf.w * 0.45, 0)),
          mats.wetStoneMat
        );
        cliffL.scale.set(0.95, wf.h * 0.24, 0.9);
        cliffL.position.set(-wf.w * 0.48, wf.h * 0.38, -0.4);
        const cliffR = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(wf.w * 0.45, 0)),
          mats.wetStoneMat
        );
        cliffR.scale.set(0.95, wf.h * 0.22, 0.9);
        cliffR.position.set(wf.w * 0.48, wf.h * 0.36, -0.4);
        const crestPool = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(wf.w * 0.74, 0.35, 2.2)),
          mats.darkMirrorWaterMat
        );
        crestPool.position.set(0, wf.h - 0.5, -0.6);
        wfGroup.add(cliffMain, cliffL, cliffR, crestPool);
        townGroup.add(wfGroup);

        // Animated waterfall curtain & splash foam added with noMerge=true
        const streamGroup = new THREE.Group();
        streamGroup.position.set(wf.x, 0, wf.z);
        streamGroup.rotation.y = wf.rotY;
        streamGroup.userData.noMerge = true;
        const stream = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(wf.w * 0.62, wf.h - 0.4, 2, 8)),
          waterfallWaterMat
        );
        stream.position.set(0, wf.h * 0.5 - 0.1, 0.75);
        streamGroup.add(stream);
        townGroup.add(streamGroup);
        waterfallStreamMeshes.push({
          mesh: stream,
          baseY: wf.h * 0.5 - 0.1,
          baseScaleY: 1,
          phase: idx * 1.35,
        });

        if (sharedTownGlowTex) {
          const foamMat = _trackMat(
            new THREE.SpriteMaterial({
              map: sharedTownGlowTex,
              color: 0xcff8ff,
              transparent: true,
              opacity: 0.55,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          const foam = new THREE.Sprite(foamMat);
          foam.position.set(0, 0.65, 1.35);
          foam.scale.set(wf.w * 0.95, 2.1, 1);
          streamGroup.add(foam);
          waterfallFoamSprites.push({
            sprite: foam,
            baseY: 0.65,
            baseScale: wf.w * 0.95,
            phase: idx * 1.1,
          });
        }
      });

      // C) Ancient Meeting Hall & Main Gate Arch (local z = 36.6) with 3-chair table + open empty crate with broken wax seal
      const hall = new THREE.Group();
      hall.position.set(MIRROR_MEETING_HALL_LOCAL.centerX, 0, MIRROR_MEETING_HALL_LOCAL.centerZ);
      const hw = MIRROR_MEETING_HALL_LOCAL.width;
      const hd = MIRROR_MEETING_HALL_LOCAL.depth;
      const hh = MIRROR_MEETING_HALL_LOCAL.wallHeight;
      const dais = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(hw + 0.8, 0.18, hd + 0.8)),
        mats.wetStoneMat
      );
      dais.position.set(0, 0.09, 0);
      addTownGroundTarget(dais);

      // Stone colonnade pillars & weathered main gate arch
      const colGeo = trackGeo(new THREE.BoxGeometry(0.65, hh, 0.65));
      for (const [px, pz] of [
        [-hw * 0.5 + 0.32, -hd * 0.5 + 0.32],
        [hw * 0.5 - 0.32, -hd * 0.5 + 0.32],
        [-hw * 0.5 + 0.32, 0],
        [hw * 0.5 - 0.32, 0],
        [-hw * 0.5 + 0.32, hd * 0.5 - 0.32],
        [hw * 0.5 - 0.32, hd * 0.5 - 0.32],
      ] as Array<[number, number]>) {
        const col = new THREE.Mesh(colGeo, mats.stoneMat);
        col.position.set(px, hh * 0.5, pz);
        hall.add(col);
      }
      const hallBackWall = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(hw - 0.6, hh * 0.72, 0.48)),
        mats.stoneMat
      );
      hallBackWall.position.set(0, hh * 0.36, hd * 0.5 - 0.25);
      const gateArchTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(hw + 0.4, 0.72, 0.74)),
        mats.wetStoneMat
      );
      gateArchTop.position.set(0, hh - 0.22, -hd * 0.5 + 0.32);
      const gateGable = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(hw + 0.2, 0.45, hd + 0.2)),
        mats.stoneMat
      );
      gateGable.position.set(0, hh + 0.22, 0);
      hall.add(dais, hallBackWall, gateArchTop, gateGable);

      // Large ancient council table + 3 carved high-backed chairs (1 head + 2 side seats)
      const tableWoodMat = mats.makeMat({ color: 0x3b2518, map: mats.barkMat.map });
      const tableTop = new THREE.Mesh(
        trackGeo(
          new THREE.BoxGeometry(
            MIRROR_MEETING_HALL_LOCAL.tableWidth,
            0.14,
            MIRROR_MEETING_HALL_LOCAL.tableDepth
          )
        ),
        tableWoodMat
      );
      tableTop.position.set(0, 0.86, 0);
      const tableLegGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.8, 1.35));
      const tLegL = new THREE.Mesh(tableLegGeo, tableWoodMat);
      tLegL.position.set(-1.55, 0.4, 0);
      const tLegR = new THREE.Mesh(tableLegGeo, tableWoodMat);
      tLegR.position.set(1.55, 0.4, 0);
      hall.add(tableTop, tLegL, tLegR);

      const buildCouncilChair = (cx: number, cz: number, rotY: number) => {
        const ch = new THREE.Group();
        ch.position.set(cx, 0, cz);
        ch.rotation.y = rotY;
        const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.1, 0.58)), tableWoodMat);
        seat.position.y = 0.52;
        const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.96, 0.1)), tableWoodMat);
        back.position.set(0, 1.0, -0.25);
        const legGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.52, 0.08));
        for (const [lx, lz] of [
          [-0.24, -0.22],
          [0.24, -0.22],
          [-0.24, 0.22],
          [0.24, 0.22],
        ]) {
          const leg = new THREE.Mesh(legGeo, tableWoodMat);
          leg.position.set(lx, 0.26, lz);
          ch.add(leg);
        }
        ch.add(seat, back);
        hall.add(ch);
      };
      // Strictly 3 council chairs around the grand meeting table
      buildCouncilChair(-1.15, -1.25, Math.PI);
      buildCouncilChair(1.15, -1.25, Math.PI);
      buildCouncilChair(0, 1.25, 0);

      // Discreet back-right corner: open empty wooden crate with broken crimson wax seal
      const brokenCrate = new THREE.Group();
      brokenCrate.position.set(hw * 0.5 - 1.3, 0.18, hd * 0.5 - 1.2);
      brokenCrate.rotation.y = -0.35;
      const bcWoodMat = mats.makeMat({ color: 0x5c3c24, map: mats.cabinWallMat.map });
      const bcShadowMat = mats.makeMat({ color: 0x120d0a });
      const bcWaxMat = mats.makeMat({ color: 0x8f1d1d, emissive: 0x330707, emissiveIntensity: 0.3 });
      const bcBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.06, 0.68)), bcWoodMat);
      bcBase.position.y = 0.03;
      const bcInterior = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.36, 0.58)), bcShadowMat);
      bcInterior.position.y = 0.22;
      const bcWallF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.44, 0.05)), bcWoodMat);
      bcWallF.position.set(0, 0.24, 0.315);
      const bcWallB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.44, 0.05)), bcWoodMat);
      bcWallB.position.set(0, 0.24, -0.315);
      const bcWallL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.44, 0.58)), bcWoodMat);
      bcWallL.position.set(-0.395, 0.24, 0);
      const bcWallR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.44, 0.58)), bcWoodMat);
      bcWallR.position.set(0.395, 0.24, 0);
      // Hinged open lid leaning back against the corner wall, revealing empty crate interior
      const bcOpenLid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.05, 0.68)), bcWoodMat);
      bcOpenLid.position.set(0, 0.72, -0.45);
      bcOpenLid.rotation.x = -1.18;
      // Split broken wax seal halves on front rim & floor beside crate
      const sealHalfA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 6, 1, false, 0, Math.PI)), bcWaxMat);
      sealHalfA.rotation.x = Math.PI / 2;
      sealHalfA.position.set(-0.04, 0.41, 0.35);
      const sealHalfB = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 6, 1, false, Math.PI, Math.PI)), bcWaxMat);
      sealHalfB.rotation.set(0.4, 0.3, 0.5);
      sealHalfB.position.set(0.14, 0.03, 0.44);
      brokenCrate.add(bcBase, bcInterior, bcWallF, bcWallB, bcWallL, bcWallR, bcOpenLid, sealHalfA, sealHalfB);
      hall.add(brokenCrate);

      const hallLight = new THREE.PointLight(0x9bc8ff, 2.8, 18, 1.35);
      hallLight.position.set(0, 3.1, 0);
      hall.add(hallLight);
      ambientLights.push(hallLight);
      townGroup.add(hall);
    } else {
      // Raiz Oca do Salgueiro:
      // A) 8 Giant weeping willow trees taller than houses (14.5m-19m) around the perimeter
      const giantWillows: Array<[number, number, number]> = [
        [-36.5, -24, 15.8],
        [36.5, -24, 16.4],
        [-37.0, 6, 17.5],
        [37.0, 6, 17.8],
        [-35.5, 34, 16.6],
        [35.5, 34, 16.9],
        [-16.5, 37.5, 15.5],
        [16.5, 37.5, 15.9],
      ];
      giantWillows.forEach(([wx, wz, wh], idx) => {
        const wGroup = new THREE.Group();
        wGroup.position.set(wx, 0, wz);
        const trunkCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, -0.3, 0),
          new THREE.Vector3(Math.sin(idx) * 0.65, wh * 0.36, Math.cos(idx) * 0.65),
          new THREE.Vector3(-Math.sin(idx) * 0.45, wh * 0.72, -Math.cos(idx) * 0.45),
        ]);
        const trunk = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(trunkCurve, 8, 1.55, 7, false)),
          mats.willowRootMat
        );
        wGroup.add(trunk);

        // Buttress surface roots radiating into perimeter soil
        for (let r = 0; r < 4; r++) {
          const ang = (r / 4) * Math.PI * 2 + idx * 0.5;
          const rCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.cos(ang) * 0.8, 2.2, Math.sin(ang) * 0.8),
            new THREE.Vector3(Math.cos(ang) * 2.8, 0.75, Math.sin(ang) * 2.8),
            new THREE.Vector3(Math.cos(ang) * 4.6, -0.2, Math.sin(ang) * 4.6),
          ]);
          const bRoot = new THREE.Mesh(
            trackGeo(new THREE.TubeGeometry(rCurve, 6, 0.42, 5, false)),
            mats.willowRootMat
          );
          wGroup.add(bRoot);
        }

        // Massive high canopy boughs & domes
        for (let c = 0; c < 4; c++) {
          const cAng = (c / 4) * Math.PI * 2 + idx * 0.7;
          const rad = c === 0 ? 0 : 4.2;
          const crown = new THREE.Mesh(
            trackGeo(new THREE.DodecahedronGeometry(c === 0 ? 5.6 : 4.4, 0)),
            mats.foliageMat
          );
          crown.scale.set(1.25, 0.72, 1.25);
          crown.position.set(
            Math.cos(cAng) * rad,
            wh * 0.78 + (c === 0 ? 1.8 : 0.4),
            Math.sin(cAng) * rad
          );
          wGroup.add(crown);
        }

        // Swaying hanging willow vine curtains around the canopy rim
        const vinePivot = new THREE.Group();
        vinePivot.position.set(0, wh * 0.76, 0);
        vinePivot.userData.noMerge = true;
        for (let v = 0; v < 7; v++) {
          const vAng = (v / 7) * Math.PI * 2 + idx * 0.3;
          const vDist = 4.6 + (v % 2) * 1.4;
          const vLen = 7.2 + (v % 3) * 1.4;
          const vine = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(0.92, vLen)),
            mats.willowVineMat
          );
          vine.position.set(Math.cos(vAng) * vDist, -vLen * 0.5, Math.sin(vAng) * vDist);
          vine.rotation.y = vAng + Math.PI / 2;
          vinePivot.add(vine);
        }
        wGroup.add(vinePivot);
        willowCurtains.push({ group: vinePivot, baseRotZ: 0, phase: idx * 0.85 });
        townGroup.add(wGroup);
      });

      // B) Thick twisted roots arching high over avenues & draping over houses (high clearance!)
      for (const arch of WILLOW_ROOT_OVERPASS_ARCHES) {
        const midX = (arch.startX + arch.endX) * 0.5;
        const midZ = (arch.startZ + arch.endZ) * 0.5;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(arch.startX, -0.35, arch.startZ),
          new THREE.Vector3(
            arch.startX * 0.65 + midX * 0.35,
            arch.peakY * 0.78,
            arch.startZ * 0.65 + midZ * 0.35
          ),
          new THREE.Vector3(midX, arch.peakY, midZ),
          new THREE.Vector3(
            arch.endX * 0.65 + midX * 0.35,
            arch.peakY * 0.76,
            arch.endZ * 0.65 + midZ * 0.35
          ),
          new THREE.Vector3(arch.endX, -0.35, arch.endZ),
        ]);
        const archMesh = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(curve, 14, arch.radius, 6, false)),
          mats.willowRootMat
        );
        townGroup.add(archMesh);
      }

      // Roots hugging outer blocks/roofs of Willow Root buildings
      for (const [hx, hz] of [
        [-23.5, -24],
        [23.5, -24],
        [-23.5, 24],
        [23.5, 24],
      ] as Array<[number, number]>) {
        const roofRootCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(hx + (hx < 0 ? -4.5 : 4.5), -0.2, hz - 2.5),
          new THREE.Vector3(hx + (hx < 0 ? -2.2 : 2.2), 4.2, hz - 0.5),
          new THREE.Vector3(hx, 6.2, hz + 1.2),
          new THREE.Vector3(hx + (hx < 0 ? 1.8 : -1.8), 3.6, hz + 3.2),
        ]);
        const roofRoot = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(roofRootCurve, 9, 0.32, 5, false)),
          mats.willowRootMat
        );
        townGroup.add(roofRoot);
      }

      // C) Sheltered forest animals resting/hopping along roots and perimeter boughs
      const rabbitMat = mats.makeMat({ color: 0xc9b49a });
      const squirrelMat = mats.makeMat({ color: 0x9c552c });
      const foxMat = mats.makeMat({ color: 0xc75c28 });
      const owlMat = mats.makeMat({ color: 0x7d6552 });
      const creamMat = mats.makeMat({ color: 0xefe3ce });

      const shelterSpecs: Array<{
        x: number;
        y: number;
        z: number;
        rotY: number;
        kind: 'rabbit' | 'fox' | 'owl' | 'squirrel';
      }> = [
        { x: -33.0, y: 0.05, z: -21.0, rotY: 0.8, kind: 'rabbit' },
        { x: 32.8, y: 0.05, z: -20.5, rotY: -1.1, kind: 'rabbit' },
        { x: -33.4, y: 0.05, z: 4.5, rotY: 1.4, kind: 'fox' },
        { x: 33.2, y: 0.05, z: 7.2, rotY: -1.7, kind: 'fox' },
        { x: -13.5, y: 0.05, z: 33.8, rotY: 2.5, kind: 'rabbit' },
        { x: 13.8, y: 0.05, z: 33.5, rotY: -2.4, kind: 'squirrel' },
        { x: -7.2, y: 0.05, z: -28.0, rotY: 0.6, kind: 'squirrel' },
        { x: 7.2, y: 0.05, z: 18.2, rotY: -0.9, kind: 'squirrel' },
        { x: -34.2, y: 7.2, z: -22.2, rotY: 0.7, kind: 'owl' },
        { x: 34.4, y: 7.8, z: 5.5, rotY: -1.5, kind: 'owl' },
        { x: -15.5, y: 6.4, z: 35.8, rotY: 2.9, kind: 'owl' },
        { x: 15.6, y: 6.6, z: 35.6, rotY: -2.8, kind: 'owl' },
      ];

      shelterSpecs.forEach((sp, idx) => {
        const grp = new THREE.Group();
        grp.position.set(sp.x, sp.y, sp.z);
        grp.rotation.y = sp.rotY;
        grp.userData.noMerge = true;
        const head = new THREE.Group();

        if (sp.kind === 'rabbit') {
          const body = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.22, 0)), rabbitMat);
          body.scale.set(0.9, 0.85, 1.25);
          body.position.y = 0.2;
          head.position.set(0, 0.34, 0.2);
          const hMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.16, 0.18)), rabbitMat);
          const earGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.18, 0.05));
          const earL = new THREE.Mesh(earGeo, rabbitMat);
          earL.position.set(-0.05, 0.14, -0.02);
          const earR = new THREE.Mesh(earGeo, rabbitMat);
          earR.position.set(0.05, 0.14, -0.02);
          head.add(hMesh, earL, earR);
          grp.add(body, head);
        } else if (sp.kind === 'squirrel') {
          const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.28)), squirrelMat);
          body.position.y = 0.14;
          const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.34, 0.14)), squirrelMat);
          tail.position.set(0, 0.28, -0.18);
          tail.rotation.x = -0.35;
          head.position.set(0, 0.24, 0.16);
          head.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.13, 0.14)), squirrelMat));
          grp.add(body, tail, head);
        } else if (sp.kind === 'fox') {
          const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.28, 0.56)), foxMat);
          body.position.y = 0.24;
          const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.16, 0.42)), foxMat);
          tail.position.set(0, 0.24, -0.4);
          tail.rotation.x = 0.25;
          const tip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.14)), creamMat);
          tip.position.set(0, 0.28, -0.58);
          head.position.set(0, 0.38, 0.32);
          const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.18, 0.24)), foxMat);
          const earGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.12, 4));
          const earL = new THREE.Mesh(earGeo, foxMat);
          earL.position.set(-0.07, 0.13, -0.02);
          const earR = new THREE.Mesh(earGeo, foxMat);
          earR.position.set(0.07, 0.13, -0.02);
          head.add(snout, earL, earR);
          grp.add(body, tail, tip, head);
        } else {
          const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 6)), owlMat);
          body.position.y = 0.22;
          const chest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.24, 0.08)), creamMat);
          chest.position.set(0, 0.2, 0.14);
          head.position.set(0, 0.48, 0.02);
          head.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.2, 0.22)), owlMat));
          grp.add(body, chest, head);
        }

        townGroup.add(grp);
        willowCritters.push({
          group: grp,
          head,
          baseY: sp.y,
          baseRotY: sp.rotY,
          kind: sp.kind,
          phase: idx * 1.27,
        });
      });
    }

    mergeStaticGroupMeshes(townGroup, {
      trackGeo,
      groundSurfaceSet: townGroundSurfaceSet,
      groundSurfaceTargets,
    });

    // Attach floating bioluminescent spores under Clarabóia's giant mushroom roof after merge
    if (meta.id === 'mushroom_skylight') {
      const sporeCount = 88;
      mushroomSporeAnchors = new Float32Array(sporeCount * 3);
      mushroomSporePositions = new Float32Array(sporeCount * 3);
      const sporeCols = new Float32Array(sporeCount * 3);
      const tmpC = new THREE.Color();
      for (let i = 0; i < sporeCount; i++) {
        const sAng = i * 2.39996;
        const sRad = 4 + ((i * 19) % 31);
        const sx = Math.cos(sAng) * sRad;
        const sy = 2.4 + ((i * 13) % 105) * 0.1;
        const sz = Math.sin(sAng) * sRad;
        mushroomSporeAnchors[i * 3] = sx;
        mushroomSporeAnchors[i * 3 + 1] = sy;
        mushroomSporeAnchors[i * 3 + 2] = sz;
        mushroomSporePositions[i * 3] = sx;
        mushroomSporePositions[i * 3 + 1] = sy;
        mushroomSporePositions[i * 3 + 2] = sz;
        tmpC.setHex(i % 3 === 0 ? 0x52f7ea : i % 3 === 1 ? 0xb484ff : 0xffcb6e);
        sporeCols[i * 3] = tmpC.r;
        sporeCols[i * 3 + 1] = tmpC.g;
        sporeCols[i * 3 + 2] = tmpC.b;
      }
      const sporeGeo = trackGeo(new THREE.BufferGeometry());
      sporeGeo.setAttribute('position', new THREE.BufferAttribute(mushroomSporePositions, 3));
      sporeGeo.setAttribute('color', new THREE.BufferAttribute(sporeCols, 3));
      const sporeMat = _trackMat(
        new THREE.PointsMaterial({
          size: 0.24,
          map: sharedTownGlowTex ?? undefined,
          vertexColors: true,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: true,
        })
      );
      mushroomSporesPoints = new THREE.Points(sporeGeo, sporeMat);
      mushroomSporesPoints.frustumCulled = false;
      townGroup.add(mushroomSporesPoints);
    }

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

  const townCenterA = TOWN_CENTER_BY_ID.mushroom_skylight;
  const townCenterB = TOWN_CENTER_BY_ID.mirror_bridge;
  const townCenterC = TOWN_CENTER_BY_ID.willow_root;
  const TOWN_ATMO_DIST_SQ = 88 * 88;

  const updateTownAtmosphere = (
    _dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    nightFactor: number,
    enableParticles = true
  ) => {
    const dxA = playerX - townCenterA.x;
    const dzA = playerZ - townCenterA.z;
    if (dxA * dxA + dzA * dzA <= TOWN_ATMO_DIST_SQ) {
      const glowMult = 0.82 + nightFactor * 0.42;
      for (let i = 0; i < mushroomCapGlowSprites.length; i++) {
        const entry = mushroomCapGlowSprites[i];
        const pulse = 0.86 + 0.14 * Math.sin(elapsed * 1.35 + entry.phase);
        entry.sprite.material.opacity = entry.baseOpacity * glowMult * pulse;
      }
      if (amanitaCauldronBrew) {
        amanitaCauldronBrew.position.y = 1.15 + Math.sin(elapsed * 2.8) * 0.018;
      }
      if (mushroomSporesPoints && mushroomSporeAnchors && mushroomSporePositions) {
        mushroomSporesPoints.visible = enableParticles;
        if (enableParticles) {
          const count = mushroomSporeAnchors.length / 3;
          for (let i = 0; i < count; i++) {
            const idx = i * 3;
            const phase = i * 0.71;
            const driftY = ((elapsed * 0.55 + phase) % 3.2) - 1.2;
            mushroomSporePositions[idx] =
              mushroomSporeAnchors[idx] + Math.sin(elapsed * 0.7 + phase) * 0.85;
            mushroomSporePositions[idx + 1] = mushroomSporeAnchors[idx + 1] + driftY;
            mushroomSporePositions[idx + 2] =
              mushroomSporeAnchors[idx + 2] + Math.cos(elapsed * 0.62 + phase) * 0.85;
          }
          mushroomSporesPoints.geometry.attributes.position.needsUpdate = true;
        }
      }
    } else if (mushroomSporesPoints) {
      mushroomSporesPoints.visible = false;
    }

    const dxB = playerX - townCenterB.x;
    const dzB = playerZ - townCenterB.z;
    if (dxB * dxB + dzB * dzB <= TOWN_ATMO_DIST_SQ) {
      for (let i = 0; i < waterfallStreamMeshes.length; i++) {
        const wf = waterfallStreamMeshes[i];
        const ripple = Math.sin(elapsed * 5.2 + wf.phase) * 0.08;
        wf.mesh.position.y = wf.baseY + ripple;
        wf.mesh.scale.x = 1 + Math.sin(elapsed * 3.8 + wf.phase) * 0.025;
      }
      for (let i = 0; i < waterfallFoamSprites.length; i++) {
        const fm = waterfallFoamSprites[i];
        const puff = Math.sin(elapsed * 3.4 + fm.phase);
        fm.sprite.position.y = fm.baseY + puff * 0.14;
        fm.sprite.scale.set(fm.baseScale * (1 + puff * 0.08), 2.1 + puff * 0.25, 1);
        fm.sprite.material.opacity = 0.45 + Math.abs(puff) * 0.18;
      }
    }

    const dxC = playerX - townCenterC.x;
    const dzC = playerZ - townCenterC.z;
    if (dxC * dxC + dzC * dzC <= TOWN_ATMO_DIST_SQ) {
      for (let i = 0; i < willowCurtains.length; i++) {
        const wc = willowCurtains[i];
        wc.group.rotation.z = wc.baseRotZ + Math.sin(elapsed * 0.95 + wc.phase) * 0.045;
      }
      for (let i = 0; i < willowCritters.length; i++) {
        const cr = willowCritters[i];
        if (cr.kind === 'rabbit') {
          const hop = Math.max(0, Math.sin(elapsed * 2.6 + cr.phase));
          cr.group.position.y = cr.baseY + Math.pow(hop, 3) * 0.14;
          cr.head.rotation.y = Math.sin(elapsed * 1.4 + cr.phase) * 0.28;
        } else if (cr.kind === 'owl') {
          cr.head.rotation.y = Math.sin(elapsed * 0.85 + cr.phase) * 0.65;
        } else {
          cr.head.rotation.y = Math.sin(elapsed * 1.9 + cr.phase) * 0.36;
          cr.head.rotation.x = Math.sin(elapsed * 2.4 + cr.phase) * 0.12;
        }
      }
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
    updateTownAtmosphere,
  };
}

// Clarabóia dos Cogumelos giant bioluminescent mushrooms & building exclusion checks
export interface ClaraboiaGiantMushroomSpec {
  bx: number;
  bz: number;
  cx: number;
  cz: number;
  h: number;
  r: number;
  pal: number;
}

export interface ClaraboiaBuildingBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxRoofY: number;
}

export const CLARABOIA_GIANT_MUSHROOM_SPECS: ReadonlyArray<ClaraboiaGiantMushroomSpec> = [
  { bx: -35.5, bz: -17.5, cx: -16.5, cz: -17.5, h: 14.6, r: 7.2, pal: 0 },
  { bx: 35.5, bz: -17.5, cx: 16.5, cz: -17.5, h: 15.2, r: 7.5, pal: 1 },
  { bx: -36.0, bz: 0.0, cx: -16.0, cz: 0.0, h: 16.4, r: 8.2, pal: 1 },
  { bx: 36.0, bz: 0.0, cx: 16.0, cz: 0.0, h: 16.0, r: 8.0, pal: 0 },
  { bx: -35.5, bz: 17.5, cx: -16.5, cz: 17.5, h: 14.8, r: 7.4, pal: 2 },
  { bx: 35.5, bz: 17.5, cx: 16.5, cz: 17.5, h: 15.4, r: 7.6, pal: 0 },
  { bx: -17.5, bz: 36.8, cx: -17.5, cz: 19.5, h: 14.2, r: 6.8, pal: 1 },
  { bx: 17.5, bz: 36.8, cx: 17.5, cz: 19.5, h: 14.4, r: 6.9, pal: 2 },
  { bx: -17.5, bz: -35.8, cx: -17.5, cz: -19.5, h: 13.8, r: 6.4, pal: 2 },
  { bx: 17.5, bz: -35.8, cx: 17.5, cz: -19.5, h: 14.0, r: 6.5, pal: 0 },
];

export function getClaraboiaBuildingExclusionBoxes(marginXZ = 0.65): ClaraboiaBuildingBox[] {
  const boxes: ClaraboiaBuildingBox[] = [];
  for (const block of TOWN_BLOCK_SLOTS) {
    boxes.push({
      id: block.id,
      minX: block.minX - marginXZ,
      maxX: block.maxX + marginXZ,
      minZ: block.minZ - marginXZ,
      maxZ: block.maxZ + marginXZ,
      maxRoofY: 11.4,
    });
  }
  const wsHalfW = AMANITA_WORKSHOP_LOCAL.width * 0.5 + marginXZ;
  const wsHalfD = AMANITA_WORKSHOP_LOCAL.depth * 0.5 + marginXZ;
  boxes.push({
    id: 'amanita_workshop',
    minX: AMANITA_WORKSHOP_LOCAL.centerX - wsHalfW,
    maxX: AMANITA_WORKSHOP_LOCAL.centerX + wsHalfW,
    minZ: AMANITA_WORKSHOP_LOCAL.centerZ - wsHalfD,
    maxZ: AMANITA_WORKSHOP_LOCAL.centerZ + wsHalfD,
    maxRoofY: 8.8,
  });
  return boxes;
}

export function isPointClearOfClaraboiaBuildings(
  x: number,
  y: number,
  z: number,
  radius = 1.0,
  boxes: ReadonlyArray<ClaraboiaBuildingBox> = getClaraboiaBuildingExclusionBoxes()
): boolean {
  for (const box of boxes) {
    if (
      y <= box.maxRoofY &&
      x + radius > box.minX &&
      x - radius < box.maxX &&
      z + radius > box.minZ &&
      z - radius < box.maxZ
    ) {
      return false;
    }
  }
  return true;
}

export function evaluateGiantMushroomClearance(
  spec: ClaraboiaGiantMushroomSpec,
  tubeRadius = 1.15,
  boxes: ReadonlyArray<ClaraboiaBuildingBox> = getClaraboiaBuildingExclusionBoxes()
): { clear: boolean; blockedAt?: string } {
  // Check base mycelial bulb (radius ~2.0m at ground level)
  if (!isPointClearOfClaraboiaBuildings(spec.bx, 0.55, spec.bz, 2.0, boxes)) {
    return { clear: false, blockedAt: 'base_bulb' };
  }
  // Sample along the exact CatmullRomCurve3 trajectory from ground root up to the cap underside
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(spec.bx, -0.35, spec.bz),
    new THREE.Vector3((spec.bx * 2 + spec.cx) / 3, spec.h * 0.42, (spec.bz * 2 + spec.cz) / 3),
    new THREE.Vector3((spec.bx + spec.cx * 2) / 3, spec.h * 0.82, (spec.bz + spec.cz * 2) / 3),
    new THREE.Vector3(spec.cx, spec.h, spec.cz),
  ]);
  for (let i = 0; i <= 20; i++) {
    const pt = curve.getPoint(i / 20);
    if (!isPointClearOfClaraboiaBuildings(pt.x, pt.y, pt.z, tubeRadius, boxes)) {
      return { clear: false, blockedAt: `stem_t_${(i / 20).toFixed(2)}` };
    }
  }
  // Cap must sit cleanly above tallest building roof
  if (spec.h - 0.5 <= 11.4) {
    return { clear: false, blockedAt: 'cap_height' };
  }
  return { clear: true };
}

// Re-export SHOP_INTERIOR_LAYOUTS so engine/tests can inspect exact interior coordinates cleanly
export { SHOP_INTERIOR_LAYOUTS };
