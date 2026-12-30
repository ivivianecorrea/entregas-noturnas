import type { ProtagonistHeldItemKind } from './protagonistHeldItems';
import type {
  BodyColorId,
  HatColorId,
  PlayerAppearance,
} from './playerAppearance';
import {
  isValidBodyColorId,
  isValidHatColorId,
} from './playerAppearance';
import type { CoopMountKind } from './coopPropsBuilder';
import type {
  CoopConnectionPhase,
  CoopStatusSnapshot,
  IngredientId,
  PotionId,
} from './types';

export const PEERJS_CDN_URL = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
export const COOP_PEER_ID_PREFIX = 'entregas-noturnas-coop-';
export const COOP_ROOM_CODE_LENGTH = 6;
export const COOP_SEND_INTERVAL_SEC = 1 / 18; // ~18 Hz lightweight state sync
export const COOP_REMOTE_LERP_RATE = 14;
export const COOP_SNAP_DISTANCE = 22;

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const ALLOWED_HELD_ITEMS = new Set<ProtagonistHeldItemKind>([
  'none',
  'parcel_box',
  'potion',
  'empty_flask',
  'ingredient',
  'watering_can',
  'water_bucket',
  'polaroid_film',
  'bestiary',
  'recipe_book',
  'polaroid_camera',
]);

const ALLOWED_POTION_IDS = new Set<PotionId>([
  'elixir_orvalho',
  'tonico_nevoa',
  'essencia_cinzas',
  'nectar_campestre',
  'infusao_silvestre',
  'filtro_lacustre',
  'elixir_crepusculo',
  'soro_asa_noturna',
  'orvalho_lunar',
  'elixir_asa_dourada',
]);

const ALLOWED_INGREDIENT_IDS = new Set<IngredientId>([
  'flor_orvalho',
  'cogumelo_vidro',
  'folha_cinza',
  'flor_campo',
  'flor_floresta',
  'flor_agua',
  'fruta_silvestre',
  'frutinha_arbusto',
  'oleo_luminoso',
  'resina',
  'pena_coruja',
  'asa_morcego',
  'esporo_dourado',
  'lagrima_espelho',
  'seiva_salgueiro',
]);

export interface CoopPlayerStatePacket {
  v: 1;
  x: number;
  y: number;
  z: number;
  yaw: number;
  headPitch: number;
  raincoat: boolean;
  mushroomCoat: boolean;
  heldItem: ProtagonistHeldItemKind;
  potionId: PotionId | null;
  ingredientId: IngredientId | null;
  bucketWater: boolean;
  canWater: number;
  walkDist: number;
  speed: number;
  sprint: boolean;
  crouch: boolean;
  crouchAmt: number;
  grounded: boolean;
  vy: number;
  mounted: boolean;
  mountKind?: CoopMountKind;
  mountX?: number;
  mountY?: number;
  mountZ?: number;
  mountYaw?: number;
  backpackOpen?: boolean;
  mirrorOpen?: boolean;
  sleeping?: boolean;
  hatColor?: HatColorId;
  bodyColor?: BodyColorId;
}

export type CoopWeatherKind =
  | 'clear'
  | 'light_rain'
  | 'heavy_rain'
  | 'light_snow'
  | 'heavy_snow';

export interface CoopWorldSyncPacket {
  v: 1;
  type: 'world_sync';
  day: number;
  hourFloat: number;
  weather: CoopWeatherKind;
  rainIntensity: number;
  snowIntensity?: number;
  doorOpen?: boolean;
  lampOn?: boolean;
  reason?: 'periodic' | 'sleep_to_night' | 'advance_day' | 'join_sync';
}

export type CoopActionKind =
  | 'squeeze_dragonfly_plush'
  | 'squeeze_frog_plush'
  | 'pet_dragonfly'
  | 'toggle_door'
  | 'toggle_lamp'
  | 'toggle_curtain'
  | 'coat_equip'
  | 'coat_hang'
  | 'sleep_to_night'
  | 'advance_day'
  | 'cutscene_wake';

export interface CoopActionEventPacket {
  v: 1;
  type: 'action';
  action: CoopActionKind;
  targetId?: string;
  flag?: boolean;
}

const ALLOWED_WEATHER_KINDS = new Set<CoopWeatherKind>([
  'clear',
  'light_rain',
  'heavy_rain',
  'light_snow',
  'heavy_snow',
]);

const ALLOWED_ACTION_KINDS = new Set<CoopActionKind>([
  'squeeze_dragonfly_plush',
  'squeeze_frog_plush',
  'pet_dragonfly',
  'toggle_door',
  'toggle_lamp',
  'toggle_curtain',
  'coat_equip',
  'coat_hang',
  'sleep_to_night',
  'advance_day',
  'cutscene_wake',
]);

export function sanitizeRemoteWorldSyncPacket(raw: unknown): CoopWorldSyncPacket | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1 || obj.type !== 'world_sync') return null;
  if (typeof obj.day !== 'number' || !Number.isFinite(obj.day)) return null;
  if (typeof obj.hourFloat !== 'number' || !Number.isFinite(obj.hourFloat)) return null;

  const rawWeather = typeof obj.weather === 'string' ? (obj.weather as CoopWeatherKind) : 'clear';
  const weather: CoopWeatherKind = ALLOWED_WEATHER_KINDS.has(rawWeather) ? rawWeather : 'clear';
  const rawReason = obj.reason;
  const reason: CoopWorldSyncPacket['reason'] =
    rawReason === 'periodic' ||
    rawReason === 'sleep_to_night' ||
    rawReason === 'advance_day' ||
    rawReason === 'join_sync'
      ? rawReason
      : 'periodic';

  return {
    v: 1,
    type: 'world_sync',
    day: Math.max(1, Math.min(9999, Math.floor(obj.day))),
    hourFloat: ((obj.hourFloat % 24) + 24) % 24,
    weather,
    rainIntensity: clampFinite(obj.rainIntensity, 0, 1, 0),
    snowIntensity:
      typeof obj.snowIntensity === 'number'
        ? clampFinite(obj.snowIntensity, 0, 1, 0)
        : undefined,
    doorOpen: typeof obj.doorOpen === 'boolean' ? obj.doorOpen : undefined,
    lampOn: typeof obj.lampOn === 'boolean' ? obj.lampOn : undefined,
    reason,
  };
}

export function sanitizeRemoteActionEventPacket(raw: unknown): CoopActionEventPacket | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1 || obj.type !== 'action') return null;
  const rawAction = typeof obj.action === 'string' ? (obj.action as CoopActionKind) : null;
  if (!rawAction || !ALLOWED_ACTION_KINDS.has(rawAction)) return null;
  return {
    v: 1,
    type: 'action',
    action: rawAction,
    targetId:
      typeof obj.targetId === 'string' ? obj.targetId.slice(0, 64) : undefined,
    flag: typeof obj.flag === 'boolean' ? obj.flag : undefined,
  };
}

export interface CoopAppearancePacket {
  v: 1;
  type: 'appearance';
  hatColor: HatColorId;
  bodyColor: BodyColorId;
}

export function sanitizeRemoteAppearancePacket(raw: unknown): PlayerAppearance | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1 || obj.type !== 'appearance') return null;
  if (!isValidHatColorId(obj.hatColor) || !isValidBodyColorId(obj.bodyColor)) {
    return null;
  }
  return {
    hatColor: obj.hatColor,
    bodyColor: obj.bodyColor,
  };
}

export function createEmptyCoopStatus(): CoopStatusSnapshot {
  return {
    phase: 'idle',
    role: 'none',
    roomCode: '',
    peerConnected: false,
    errorText: null,
  };
}

export function normalizeCoopRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

export function generateCoopRoomCode(rng: () => number = Math.random): string {
  let out = '';
  for (let i = 0; i < COOP_ROOM_CODE_LENGTH; i++) {
    const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * ROOM_CODE_ALPHABET.length);
    out += ROOM_CODE_ALPHABET[idx];
  }
  return out;
}

export function roomCodeToPeerId(code: string): string {
  return `${COOP_PEER_ID_PREFIX}${normalizeCoopRoomCode(code)}`;
}

function clampFinite(value: unknown, min: number, max: number, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function compactCoopPacket(packet: CoopPlayerStatePacket): CoopPlayerStatePacket {
  return {
    v: 1,
    x: round3(packet.x),
    y: round3(packet.y),
    z: round3(packet.z),
    yaw: round3(packet.yaw),
    headPitch: round3(packet.headPitch),
    raincoat: Boolean(packet.raincoat),
    mushroomCoat: Boolean(packet.mushroomCoat),
    heldItem: packet.heldItem,
    potionId: packet.potionId,
    ingredientId: packet.ingredientId,
    bucketWater: Boolean(packet.bucketWater),
    canWater: round3(packet.canWater),
    walkDist: round3(packet.walkDist),
    speed: round3(packet.speed),
    sprint: Boolean(packet.sprint),
    crouch: Boolean(packet.crouch),
    crouchAmt: round3(packet.crouchAmt),
    grounded: Boolean(packet.grounded),
    vy: round3(packet.vy),
    mounted: Boolean(packet.mounted),
    mountKind:
      packet.mountKind === 'dragonfly' || packet.mountKind === 'giant_frog'
        ? packet.mountKind
        : 'none',
    mountX: typeof packet.mountX === 'number' ? round3(packet.mountX) : undefined,
    mountY: typeof packet.mountY === 'number' ? round3(packet.mountY) : undefined,
    mountZ: typeof packet.mountZ === 'number' ? round3(packet.mountZ) : undefined,
    mountYaw: typeof packet.mountYaw === 'number' ? round3(packet.mountYaw) : undefined,
    backpackOpen: Boolean(packet.backpackOpen),
    mirrorOpen: Boolean(packet.mirrorOpen),
    sleeping: Boolean(packet.sleeping),
  };
}

export function sanitizeRemotePlayerPacket(raw: unknown): CoopPlayerStatePacket | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1) return null;
  if (
    typeof obj.x !== 'number' ||
    !Number.isFinite(obj.x) ||
    typeof obj.y !== 'number' ||
    !Number.isFinite(obj.y) ||
    typeof obj.z !== 'number' ||
    !Number.isFinite(obj.z) ||
    typeof obj.yaw !== 'number' ||
    !Number.isFinite(obj.yaw)
  ) {
    return null;
  }

  const rawItem = typeof obj.heldItem === 'string' ? (obj.heldItem as ProtagonistHeldItemKind) : 'none';
  const heldItem: ProtagonistHeldItemKind = ALLOWED_HELD_ITEMS.has(rawItem) ? rawItem : 'none';

  const rawPotion = typeof obj.potionId === 'string' ? (obj.potionId as PotionId) : null;
  const potionId: PotionId | null = rawPotion && ALLOWED_POTION_IDS.has(rawPotion) ? rawPotion : null;

  const rawIngredient =
    typeof obj.ingredientId === 'string' ? (obj.ingredientId as IngredientId) : null;
  const ingredientId: IngredientId | null =
    rawIngredient && ALLOWED_INGREDIENT_IDS.has(rawIngredient) ? rawIngredient : null;

  return {
    v: 1,
    x: clampFinite(obj.x, -4096, 4096, 0),
    y: clampFinite(obj.y, -256, 512, 0),
    z: clampFinite(obj.z, -4096, 4096, 0),
    yaw: clampFinite(obj.yaw, -1000, 1000, 0),
    headPitch: clampFinite(obj.headPitch, -1.55, 1.55, 0),
    raincoat: obj.raincoat === true,
    mushroomCoat: obj.mushroomCoat === true,
    heldItem,
    potionId,
    ingredientId,
    bucketWater: obj.bucketWater === true,
    canWater: clampFinite(obj.canWater, 0, 100, 0),
    walkDist: clampFinite(obj.walkDist, -1e6, 1e6, 0),
    speed: clampFinite(obj.speed, 0, 80, 0),
    sprint: obj.sprint === true,
    crouch: obj.crouch === true,
    crouchAmt: clampFinite(obj.crouchAmt, 0, 1, 0),
    grounded: obj.grounded !== false,
    vy: clampFinite(obj.vy, -80, 80, 0),
    mounted: obj.mounted === true,
    mountKind:
      obj.mountKind === 'dragonfly' || obj.mountKind === 'giant_frog'
        ? obj.mountKind
        : obj.mounted === true
        ? 'dragonfly'
        : 'none',
    mountX:
      typeof obj.mountX === 'number' && Number.isFinite(obj.mountX)
        ? clampFinite(obj.mountX, -4096, 4096, 0)
        : undefined,
    mountY:
      typeof obj.mountY === 'number' && Number.isFinite(obj.mountY)
        ? clampFinite(obj.mountY, -256, 512, 0)
        : undefined,
    mountZ:
      typeof obj.mountZ === 'number' && Number.isFinite(obj.mountZ)
        ? clampFinite(obj.mountZ, -4096, 4096, 0)
        : undefined,
    mountYaw:
      typeof obj.mountYaw === 'number' && Number.isFinite(obj.mountYaw)
        ? clampFinite(obj.mountYaw, -1000, 1000, 0)
        : undefined,
    backpackOpen: obj.backpackOpen === true,
    mirrorOpen: obj.mirrorOpen === true,
    sleeping: obj.sleeping === true,
    hatColor: isValidHatColorId(obj.hatColor) ? obj.hatColor : undefined,
    bodyColor: isValidBodyColorId(obj.bodyColor) ? obj.bodyColor : undefined,
  };
}

export function lerpAngleRad(from: number, to: number, alpha: number): number {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * alpha;
}

/**
 * Frame-rate-independent exponential smoothing for remote player state.
 * Mutates `current` in place to avoid per-frame allocations.
 */
export function lerpRemotePlayerState(
  current: CoopPlayerStatePacket,
  target: CoopPlayerStatePacket,
  dt: number,
  rate = COOP_REMOTE_LERP_RATE
): number {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const distSq =
    (target.x - current.x) * (target.x - current.x) +
    (target.y - current.y) * (target.y - current.y) +
    (target.z - current.z) * (target.z - current.z);
  const prevYaw = current.yaw;

  if (distSq > COOP_SNAP_DISTANCE * COOP_SNAP_DISTANCE) {
    current.x = target.x;
    current.y = target.y;
    current.z = target.z;
    current.yaw = target.yaw;
    current.headPitch = target.headPitch;
    current.walkDist = target.walkDist;
  } else {
    const alpha = 1 - Math.exp(-Math.max(1, rate) * safeDt);
    current.x += (target.x - current.x) * alpha;
    current.y += (target.y - current.y) * alpha;
    current.z += (target.z - current.z) * alpha;
    current.yaw = lerpAngleRad(current.yaw, target.yaw, alpha);
    current.headPitch += (target.headPitch - current.headPitch) * alpha;
    current.walkDist += (target.walkDist - current.walkDist) * alpha;
  }

  current.speed = target.speed;
  current.crouchAmt += (target.crouchAmt - current.crouchAmt) * (1 - Math.exp(-16 * safeDt));
  current.vy = target.vy;
  current.raincoat = target.raincoat;
  current.mushroomCoat = target.mushroomCoat;
  current.heldItem = target.heldItem;
  current.potionId = target.potionId;
  current.ingredientId = target.ingredientId;
  current.bucketWater = target.bucketWater;
  current.canWater = target.canWater;
  current.sprint = target.sprint;
  current.crouch = target.crouch;
  current.grounded = target.grounded;
  current.mounted = target.mounted;
  current.backpackOpen = Boolean(target.backpackOpen);
  current.mirrorOpen = Boolean(target.mirrorOpen);
  current.sleeping = Boolean(target.sleeping);
  current.mountKind = target.mountKind ?? (target.mounted ? 'dragonfly' : 'none');
  const mountAlpha = 1 - Math.exp(-Math.max(1, rate) * safeDt);
  if (typeof target.mountX === 'number' && typeof target.mountY === 'number' && typeof target.mountZ === 'number') {
    if (
      typeof current.mountX !== 'number' ||
      typeof current.mountY !== 'number' ||
      typeof current.mountZ !== 'number' ||
      Math.hypot(target.mountX - current.mountX, target.mountZ - current.mountZ) > COOP_SNAP_DISTANCE
    ) {
      current.mountX = target.mountX;
      current.mountY = target.mountY;
      current.mountZ = target.mountZ;
      current.mountYaw = target.mountYaw ?? target.yaw;
    } else {
      current.mountX += (target.mountX - current.mountX) * mountAlpha;
      current.mountY += (target.mountY - current.mountY) * mountAlpha;
      current.mountZ += (target.mountZ - current.mountZ) * mountAlpha;
      current.mountYaw = lerpAngleRad(
        current.mountYaw ?? target.yaw,
        target.mountYaw ?? target.yaw,
        mountAlpha
      );
    }
  } else {
    current.mountX = undefined;
    current.mountY = undefined;
    current.mountZ = undefined;
    current.mountYaw = undefined;
  }

  return Math.atan2(Math.sin(current.yaw - prevYaw), Math.cos(current.yaw - prevYaw));
}

// Minimal runtime typings for PeerJS loaded via CDN (no npm bundle bloat or custom backend)
interface PeerJsConnection {
  open: boolean;
  on: (event: string, listener: (...args: unknown[]) => void) => void;
  send: (data: unknown) => void;
  close: () => void;
}

interface PeerJsInstance {
  id: string;
  destroyed: boolean;
  on: (event: string, listener: (...args: unknown[]) => void) => void;
  connect: (peerId: string, options?: { reliable?: boolean; serialization?: string }) => PeerJsConnection;
  destroy: () => void;
}

type PeerJsConstructor = new (id?: string, options?: Record<string, unknown>) => PeerJsInstance;

declare global {
  interface Window {
    Peer?: PeerJsConstructor;
  }
}

let peerJsLoadPromise: Promise<PeerJsConstructor> | null = null;

export function loadPeerJsFromCdn(): Promise<PeerJsConstructor> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('PeerJS requires a browser environment.'));
  }
  if (window.Peer) {
    return Promise.resolve(window.Peer);
  }
  if (peerJsLoadPromise) {
    return peerJsLoadPromise;
  }

  peerJsLoadPromise = new Promise<PeerJsConstructor>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-peerjs-cdn="true"]');
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.Peer) resolve(window.Peer);
        else {
          peerJsLoadPromise = null;
          reject(new Error('PeerJS failed to initialize.'));
        }
      });
      existing.addEventListener('error', () => {
        peerJsLoadPromise = null;
        reject(new Error('Failed to load PeerJS CDN.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.src = PEERJS_CDN_URL;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.peerjsCdn = 'true';
    script.onload = () => {
      if (window.Peer) {
        resolve(window.Peer);
      } else {
        peerJsLoadPromise = null;
        reject(new Error('PeerJS script loaded without global Peer constructor.'));
      }
    };
    script.onerror = () => {
      peerJsLoadPromise = null;
      script.remove();
      reject(new Error('Failed to load PeerJS from CDN.'));
    };
    document.head.appendChild(script);
  });

  return peerJsLoadPromise;
}

export interface CoopSessionCallbacks {
  onStatusChange: (status: CoopStatusSnapshot) => void;
  onRemoteState: (packet: CoopPlayerStatePacket) => void;
  onRemoteAppearance?: (appearance: PlayerAppearance) => void;
  onRemoteWorldSync?: (packet: CoopWorldSyncPacket) => void;
  onRemoteAction?: (packet: CoopActionEventPacket) => void;
  onPeerConnected: () => void;
  onPeerDisconnected: (reason: 'left' | 'error') => void;
  formatError: (code: 'cdn_failed' | 'room_not_found' | 'id_taken' | 'network' | 'invalid_code') => string;
}

export class CoopSessionManager {
  private peer: PeerJsInstance | null = null;
  private conn: PeerJsConnection | null = null;
  private status: CoopStatusSnapshot = createEmptyCoopStatus();
  private sendAccumulator = 0;
  private connectTimer: number | null = null;
  private sessionSeq = 0;
  private disposed = false;

  constructor(private readonly callbacks: CoopSessionCallbacks) {}

  public getStatus(): CoopStatusSnapshot {
    return { ...this.status };
  }

  public isConnected(): boolean {
    return this.status.peerConnected && Boolean(this.conn?.open);
  }

  public canSendNow(dt: number): boolean {
    if (!this.isConnected()) return false;
    this.sendAccumulator += dt;
    if (this.sendAccumulator < COOP_SEND_INTERVAL_SEC) return false;
    this.sendAccumulator = 0;
    return true;
  }

  public sendState(packet: CoopPlayerStatePacket): void {
    if (!this.conn || !this.conn.open) return;
    try {
      this.conn.send(compactCoopPacket(packet));
    } catch {
      // Ignore transient WebRTC send errors; close handler will clean up if dropped.
    }
  }

  public sendAppearance(appearance: PlayerAppearance): void {
    if (!this.conn || !this.conn.open) return;
    const payload: CoopAppearancePacket = {
      v: 1,
      type: 'appearance',
      hatColor: appearance.hatColor,
      bodyColor: appearance.bodyColor,
    };
    try {
      this.conn.send(payload);
    } catch {
      // Ignore transient WebRTC send errors.
    }
  }

  public sendWorldSync(packet: Omit<CoopWorldSyncPacket, 'v' | 'type'>): void {
    if (!this.conn || !this.conn.open) return;
    const payload: CoopWorldSyncPacket = {
      v: 1,
      type: 'world_sync',
      day: Math.max(1, Math.floor(packet.day)),
      hourFloat: ((packet.hourFloat % 24) + 24) % 24,
      weather: packet.weather,
      rainIntensity: Math.max(0, Math.min(1, packet.rainIntensity)),
      doorOpen: packet.doorOpen,
      lampOn: packet.lampOn,
      reason: packet.reason ?? 'periodic',
    };
    try {
      this.conn.send(payload);
    } catch {
      // Ignore transient WebRTC send errors.
    }
  }

  public sendActionEvent(
    action: CoopActionKind,
    targetId?: string,
    flag?: boolean
  ): void {
    if (!this.conn || !this.conn.open) return;
    const payload: CoopActionEventPacket = {
      v: 1,
      type: 'action',
      action,
      targetId,
      flag,
    };
    try {
      this.conn.send(payload);
    } catch {
      // Ignore transient WebRTC send errors.
    }
  }

  private setStatus(
    phase: CoopConnectionPhase,
    role: CoopStatusSnapshot['role'],
    roomCode: string,
    peerConnected: boolean,
    errorText: string | null = null
  ) {
    this.status = { phase, role, roomCode, peerConnected, errorText };
    this.callbacks.onStatusChange({ ...this.status });
  }

  private clearConnectTimer() {
    if (this.connectTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
  }

  private teardownPeer(emitIdle: boolean) {
    this.sessionSeq += 1;
    this.clearConnectTimer();
    this.sendAccumulator = 0;
    const oldConn = this.conn;
    const oldPeer = this.peer;
    this.conn = null;
    this.peer = null;
    if (oldConn) {
      try {
        oldConn.close();
      } catch {
        // noop
      }
    }
    if (oldPeer) {
      try {
        oldPeer.destroy();
      } catch {
        // noop
      }
    }
    if (emitIdle) {
      this.setStatus('idle', 'none', '', false, null);
    }
  }

  private attachConnectionHandlers(
    conn: PeerJsConnection,
    seq: number,
    role: 'host' | 'guest',
    roomCode: string
  ) {
    this.conn = conn;
    let opened = false;

    const handleDisconnect = (reason: 'left' | 'error') => {
      if (this.disposed || this.sessionSeq !== seq) return;
      if (this.conn !== conn) return;
      this.clearConnectTimer();
      this.conn = null;
      const wasConnected = opened;
      opened = false;

      if (role === 'host' && this.peer && !this.peer.destroyed) {
        // Host stays alive in the same room waiting for a reconnect without freezing.
        this.setStatus('hosting', 'host', roomCode, false, null);
      } else {
        this.teardownPeer(false);
        this.setStatus(
          reason === 'error' ? 'error' : 'idle',
          'none',
          '',
          false,
          reason === 'error' ? this.callbacks.formatError('network') : null
        );
      }

      if (wasConnected) {
        this.callbacks.onPeerDisconnected(reason);
      }
    };

    conn.on('open', () => {
      if (this.disposed || this.sessionSeq !== seq || this.conn !== conn) return;
      opened = true;
      this.clearConnectTimer();
      this.sendAccumulator = COOP_SEND_INTERVAL_SEC; // Send initial snapshot immediately
      this.setStatus('connected', role, roomCode, true, null);
      this.callbacks.onPeerConnected();
    });

    conn.on('data', (raw: unknown) => {
      if (this.disposed || this.sessionSeq !== seq || this.conn !== conn) return;
      const worldSync = sanitizeRemoteWorldSyncPacket(raw);
      if (worldSync) {
        this.callbacks.onRemoteWorldSync?.(worldSync);
        return;
      }
      const actionEv = sanitizeRemoteActionEventPacket(raw);
      if (actionEv) {
        this.callbacks.onRemoteAction?.(actionEv);
        return;
      }
      const appearance = sanitizeRemoteAppearancePacket(raw);
      if (appearance) {
        this.callbacks.onRemoteAppearance?.(appearance);
        return;
      }
      const packet = sanitizeRemotePlayerPacket(raw);
      if (packet) {
        this.callbacks.onRemoteState(packet);
      }
    });

    conn.on('close', () => handleDisconnect('left'));
    conn.on('error', () => handleDisconnect('error'));
  }

  public async createRoom(): Promise<void> {
    if (this.disposed) return;
    const wasConnected = this.isConnected();
    this.teardownPeer(false);
    if (wasConnected) {
      this.callbacks.onPeerDisconnected('left');
    }

    const seq = this.sessionSeq;
    const code = generateCoopRoomCode();
    this.setStatus('loading', 'host', code, false, null);

    let PeerCtor: PeerJsConstructor;
    try {
      PeerCtor = await loadPeerJsFromCdn();
    } catch {
      if (this.disposed || this.sessionSeq !== seq) return;
      this.setStatus('error', 'none', '', false, this.callbacks.formatError('cdn_failed'));
      return;
    }

    if (this.disposed || this.sessionSeq !== seq) return;

    const peerId = roomCodeToPeerId(code);
    let peer: PeerJsInstance;
    try {
      peer = new PeerCtor(peerId, { debug: 0 });
    } catch {
      this.setStatus('error', 'none', '', false, this.callbacks.formatError('network'));
      return;
    }
    this.peer = peer;

    peer.on('open', () => {
      if (this.disposed || this.sessionSeq !== seq) return;
      this.setStatus('hosting', 'host', code, false, null);
    });

    peer.on('connection', (incoming: unknown) => {
      if (this.disposed || this.sessionSeq !== seq) return;
      const conn = incoming as PeerJsConnection;
      if (this.conn && this.conn.open) {
        // Strictly cap room at 2 players.
        try {
          conn.close();
        } catch {
          // noop
        }
        return;
      }
      this.attachConnectionHandlers(conn, seq, 'host', code);
    });

    peer.on('error', (err: unknown) => {
      if (this.disposed || this.sessionSeq !== seq) return;
      const errType = (err as { type?: string } | null)?.type ?? '';
      const msgKey = errType === 'unavailable-id' ? 'id_taken' : 'network';
      const hadPeer = this.status.peerConnected;
      this.teardownPeer(false);
      this.setStatus('error', 'none', '', false, this.callbacks.formatError(msgKey));
      if (hadPeer) {
        this.callbacks.onPeerDisconnected('error');
      }
    });

    peer.on('disconnected', () => {
      if (this.disposed || this.sessionSeq !== seq) return;
      if (!this.status.peerConnected) {
        this.setStatus('error', 'none', '', false, this.callbacks.formatError('network'));
      }
    });
  }

  public async joinRoom(rawCode: string): Promise<void> {
    if (this.disposed) return;
    const code = normalizeCoopRoomCode(rawCode);
    if (code.length < 4) {
      this.setStatus('error', 'none', code, false, this.callbacks.formatError('invalid_code'));
      return;
    }

    const wasConnected = this.isConnected();
    this.teardownPeer(false);
    if (wasConnected) {
      this.callbacks.onPeerDisconnected('left');
    }

    const seq = this.sessionSeq;
    this.setStatus('loading', 'guest', code, false, null);

    let PeerCtor: PeerJsConstructor;
    try {
      PeerCtor = await loadPeerJsFromCdn();
    } catch {
      if (this.disposed || this.sessionSeq !== seq) return;
      this.setStatus('error', 'none', code, false, this.callbacks.formatError('cdn_failed'));
      return;
    }

    if (this.disposed || this.sessionSeq !== seq) return;

    let peer: PeerJsInstance;
    try {
      peer = new PeerCtor(undefined, { debug: 0 });
    } catch {
      this.setStatus('error', 'none', code, false, this.callbacks.formatError('network'));
      return;
    }
    this.peer = peer;

    if (typeof window !== 'undefined') {
      this.connectTimer = window.setTimeout(() => {
        if (this.disposed || this.sessionSeq !== seq || this.status.peerConnected) return;
        this.teardownPeer(false);
        this.setStatus('error', 'none', code, false, this.callbacks.formatError('room_not_found'));
      }, 12000);
    }

    peer.on('open', () => {
      if (this.disposed || this.sessionSeq !== seq) return;
      this.setStatus('connecting', 'guest', code, false, null);
      const targetId = roomCodeToPeerId(code);
      const conn = peer.connect(targetId, { reliable: false, serialization: 'json' });
      this.attachConnectionHandlers(conn, seq, 'guest', code);
    });

    peer.on('error', (err: unknown) => {
      if (this.disposed || this.sessionSeq !== seq) return;
      const errType = (err as { type?: string } | null)?.type ?? '';
      const msgKey = errType === 'peer-unavailable' ? 'room_not_found' : 'network';
      const hadPeer = this.status.peerConnected;
      this.teardownPeer(false);
      this.setStatus('error', 'none', code, false, this.callbacks.formatError(msgKey));
      if (hadPeer) {
        this.callbacks.onPeerDisconnected('error');
      }
    });
  }

  public leaveRoom(): void {
    const wasConnected = this.isConnected();
    this.teardownPeer(true);
    if (wasConnected) {
      this.callbacks.onPeerDisconnected('left');
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.teardownPeer(false);
  }
}
