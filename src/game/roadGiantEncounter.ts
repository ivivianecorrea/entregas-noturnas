export const MIN_DAY_FOR_ROAD_GIANT = 6;
export const GIANT_MONSTER_HEIGHT_M = 16.8;
export const ROAD_GIANT_GRACE_SEC = 0.6;
export const ROAD_GIANT_STILL_TO_PASS_SEC = 0.78;
export const ROAD_GIANT_MOVING_DEBOUNCE_SEC = 0.14;
export const ROAD_GIANT_PASS_DURATION_SEC = 4.2;

export const CRUSH_NOTICE_END_SEC = 0.9;
export const CRUSH_STRIDE_END_SEC = 1.95;
export const CRUSH_LIFT_END_SEC = 2.75;
export const CRUSH_IMPACT_SEC = 2.98;
export const CRUSH_BLACKOUT_HOLD_SEC = 0.95;
export const CRUSH_TOTAL_END_SEC = CRUSH_IMPACT_SEC + CRUSH_BLACKOUT_HOLD_SEC;

export type RoadGiantPhase =
  | 'idle'
  | 'crossing'
  | 'pass_cutscene'
  | 'crush_cutscene';

export type RoadGiantCrushStage =
  | 'none'
  | 'notice'
  | 'stride_in'
  | 'foot_lift'
  | 'stomp_down'
  | 'impact_blackout';

export type RoadGiantEvent =
  | 'none'
  | 'play_step'
  | 'play_notice'
  | 'play_impact'
  | 'pass_completed'
  | 'trigger_death_restart';

export interface RoadGiantState {
  phase: RoadGiantPhase;
  crushStage: RoadGiantCrushStage;
  phaseTimer: number;
  graceElapsed: number;
  stillTimer: number;
  movingTimer: number;
  anchorSet: boolean;
  anchorX: number;
  anchorY: number;
  anchorZ: number;

  // World trajectory & facing
  spawnX: number;
  spawnZ: number;
  startSideX: number;
  startSideZ: number;
  endSideX: number;
  endSideZ: number;
  monsterX: number;
  monsterZ: number;
  monsterYaw: number;
  walkPhase: number;
  stepCueAccum: number;

  // Player freeze spot during cutscenes
  playerHoldX: number;
  playerHoldY: number;
  playerHoldZ: number;
  camStartX: number;
  camStartY: number;
  camStartZ: number;
  camStartYaw: number;
  camStartPitch: number;

  // Pose & HUD flags
  headLookYawOffset: number;
  headLookPitch: number;
  eyeAlertGlow: number;
  footLiftProgress: number; // 0 = planted, 1 = raised high overhead
  footStompOffsetY: number; // extra drop toward player eye/ground on stomp
  showWarning: boolean;
  blackoutScreen: boolean;
  opacityFade: number;

  // Spawn pacing (resets appropriately per night)
  roadNightTravelTimer: number;
  nextTriggerDelaySec: number;
  lastTriggeredDay: number | null;
}

export interface RoadGiantEligibilityInput {
  day: number;
  isNight: boolean;
  inCabinSafeZone: boolean;
  inTownZone: boolean;
  distanceToRoad: number;
  hasActiveModal: boolean;
  wakeCutsceneActive: boolean;
  jumpscareActive: boolean;
  isBeingDragged: boolean;
}

export interface RoadGiantStepInput {
  dt: number;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerEyeY: number;
  playerSpeedHoriz: number;
  inputMoving: boolean;
  cameraYaw: number;
  cameraPitch: number;
}

export interface RoadGiantStepOutput {
  events: RoadGiantEvent[];
  lockPlayerControl: boolean;
  overrideCamera: boolean;
  camPosX: number;
  camPosY: number;
  camPosZ: number;
  camLookX: number;
  camLookY: number;
  camLookZ: number;
  restoreYaw: number;
  restorePitch: number;
}

export function createRoadGiantState(): RoadGiantState {
  return {
    phase: 'idle',
    crushStage: 'none',
    phaseTimer: 0,
    graceElapsed: 0,
    stillTimer: 0,
    movingTimer: 0,
    anchorSet: false,
    anchorX: 0,
    anchorY: 0,
    anchorZ: 0,
    spawnX: 0,
    spawnZ: 0,
    startSideX: 0,
    startSideZ: 0,
    endSideX: 0,
    endSideZ: 0,
    monsterX: 0,
    monsterZ: 0,
    monsterYaw: 0,
    walkPhase: 0,
    stepCueAccum: 0,
    playerHoldX: 0,
    playerHoldY: 0,
    playerHoldZ: 0,
    camStartX: 0,
    camStartY: 0,
    camStartZ: 0,
    camStartYaw: 0,
    camStartPitch: 0,
    headLookYawOffset: 0,
    headLookPitch: 0,
    eyeAlertGlow: 0,
    footLiftProgress: 0,
    footStompOffsetY: 0,
    showWarning: false,
    blackoutScreen: false,
    opacityFade: 1,
    roadNightTravelTimer: 0,
    nextTriggerDelaySec: 12,
    lastTriggeredDay: null,
  };
}

export function canTriggerRoadGiantEncounter(
  state: Readonly<RoadGiantState>,
  input: Readonly<RoadGiantEligibilityInput>
): boolean {
  if (input.day < MIN_DAY_FOR_ROAD_GIANT) return false;
  if (state.phase !== 'idle') return false;
  if (state.lastTriggeredDay === input.day) return false;
  if (!input.isNight) return false;
  if (input.inCabinSafeZone || input.inTownZone) return false;
  if (input.distanceToRoad > 13.5) return false;
  if (
    input.hasActiveModal ||
    input.wakeCutsceneActive ||
    input.jumpscareActive ||
    input.isBeingDragged
  ) {
    return false;
  }
  return true;
}

export function startRoadGiantCrossing(
  state: RoadGiantState,
  params: {
    day: number;
    playerX: number;
    playerY: number;
    playerZ: number;
    playerEyeY: number;
    forwardX: number;
    forwardZ: number;
    sideSign?: 1 | -1;
    cameraYaw: number;
    cameraPitch: number;
  }
): void {
  const fLen = Math.hypot(params.forwardX, params.forwardZ) || 1;
  const fx = params.forwardX / fLen;
  const fz = params.forwardZ / fLen;
  // Perpendicular vector across the road
  const px = -fz;
  const pz = fx;
  const side = params.sideSign ?? 1;

  const aheadDist = 18.5;
  const halfCross = 12.5;
  const centerX = params.playerX + fx * aheadDist;
  const centerZ = params.playerZ + fz * aheadDist;

  state.phase = 'crossing';
  state.crushStage = 'none';
  state.phaseTimer = 0;
  state.graceElapsed = 0;
  state.stillTimer = 0;
  state.movingTimer = 0;
  state.anchorSet = false;
  state.anchorX = params.playerX;
  state.anchorY = params.playerY;
  state.anchorZ = params.playerZ;

  state.spawnX = centerX;
  state.spawnZ = centerZ;
  state.startSideX = centerX - px * side * halfCross;
  state.startSideZ = centerZ - pz * side * halfCross;
  state.endSideX = centerX + px * side * 24.0;
  state.endSideZ = centerZ + pz * side * 24.0;

  state.monsterX = state.startSideX;
  state.monsterZ = state.startSideZ;
  state.monsterYaw = Math.atan2(
    state.endSideX - state.startSideX,
    state.endSideZ - state.startSideZ
  );
  state.walkPhase = 0;
  state.stepCueAccum = 0.35;

  state.playerHoldX = params.playerX;
  state.playerHoldY = params.playerY;
  state.playerHoldZ = params.playerZ;
  state.camStartX = params.playerX;
  state.camStartY = params.playerEyeY;
  state.camStartZ = params.playerZ;
  state.camStartYaw = params.cameraYaw;
  state.camStartPitch = params.cameraPitch;

  state.headLookYawOffset = 0;
  state.headLookPitch = 0;
  state.eyeAlertGlow = 0.25;
  state.footLiftProgress = 0;
  state.footStompOffsetY = 0;
  state.showWarning = true;
  state.blackoutScreen = false;
  state.opacityFade = 1;
  state.lastTriggeredDay = params.day;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function stepRoadGiantEncounter(
  state: RoadGiantState,
  input: Readonly<RoadGiantStepInput>
): RoadGiantStepOutput {
  const dt = Math.max(0, Math.min(0.1, input.dt));
  const out: RoadGiantStepOutput = {
    events: [],
    lockPlayerControl: false,
    overrideCamera: false,
    camPosX: input.playerX,
    camPosY: input.playerEyeY,
    camPosZ: input.playerZ,
    camLookX: state.monsterX,
    camLookY: 9.5,
    camLookZ: state.monsterZ,
    restoreYaw: input.cameraYaw,
    restorePitch: input.cameraPitch,
  };

  if (state.phase === 'idle') {
    state.showWarning = false;
    state.blackoutScreen = false;
    return out;
  }

  if (state.phase === 'crossing') {
    state.phaseTimer += dt;
    state.graceElapsed += dt;

    // Cross slowly across the road ahead of the player
    const walkSpeed = 3.1;
    const dx = state.endSideX - state.startSideX;
    const dz = state.endSideZ - state.startSideZ;
    const totalLen = Math.hypot(dx, dz) || 1;
    const ux = dx / totalLen;
    const uz = dz / totalLen;

    state.monsterX += ux * walkSpeed * dt;
    state.monsterZ += uz * walkSpeed * dt;
    state.walkPhase += dt * 3.1;
    state.stepCueAccum += dt * 1.15;
    if (state.stepCueAccum >= 1) {
      state.stepCueAccum -= 1;
      out.events.push('play_step');
    }

    state.showWarning = true;
    state.blackoutScreen = false;

    if (state.graceElapsed >= ROAD_GIANT_GRACE_SEC) {
      if (!state.anchorSet) {
        state.anchorSet = true;
        state.anchorX = input.playerX;
        state.anchorY = input.playerY;
        state.anchorZ = input.playerZ;
      }

      const dispHoriz = Math.hypot(
        input.playerX - state.anchorX,
        input.playerZ - state.anchorZ
      );
      const dispVert = Math.abs(input.playerY - state.anchorY);
      const playerActivelyMoving =
        input.inputMoving ||
        input.playerSpeedHoriz > 0.42 ||
        dispHoriz > 0.42 ||
        dispVert > 0.35;

      if (playerActivelyMoving) {
        state.movingTimer += dt;
        state.stillTimer = Math.max(0, state.stillTimer - dt * 1.5);
      } else {
        state.stillTimer += dt;
        state.movingTimer = Math.max(0, state.movingTimer - dt * 1.5);
      }

      if (state.movingTimer >= ROAD_GIANT_MOVING_DEBOUNCE_SEC) {
        // Player kept moving -> trigger crush cutscene
        state.phase = 'crush_cutscene';
        state.crushStage = 'notice';
        state.phaseTimer = 0;
        state.playerHoldX = input.playerX;
        state.playerHoldY = input.playerY;
        state.playerHoldZ = input.playerZ;
        state.camStartX = input.playerX;
        state.camStartY = input.playerEyeY;
        state.camStartZ = input.playerZ;
        state.camStartYaw = input.cameraYaw;
        state.camStartPitch = input.cameraPitch;
        state.showWarning = true;
        out.events.push('play_notice');
        out.lockPlayerControl = true;
        out.overrideCamera = true;
        return out;
      }

      if (
        state.stillTimer >= ROAD_GIANT_STILL_TO_PASS_SEC ||
        state.phaseTimer >= 3.0
      ) {
        // Player stood still -> smoothly hand off to passing cutscene
        state.phase = 'pass_cutscene';
        state.phaseTimer = 0;
        state.playerHoldX = input.playerX;
        state.playerHoldY = input.playerY;
        state.playerHoldZ = input.playerZ;
        state.camStartX = input.playerX;
        state.camStartY = input.playerEyeY;
        state.camStartZ = input.playerZ;
        state.camStartYaw = input.cameraYaw;
        state.camStartPitch = input.cameraPitch;
        out.lockPlayerControl = true;
        out.overrideCamera = true;
        return out;
      }
    }

    return out;
  }

  if (state.phase === 'pass_cutscene') {
    state.phaseTimer += dt;
    out.lockPlayerControl = true;
    out.overrideCamera = true;

    const dx = state.endSideX - state.startSideX;
    const dz = state.endSideZ - state.startSideZ;
    const totalLen = Math.hypot(dx, dz) || 1;
    const ux = dx / totalLen;
    const uz = dz / totalLen;

    const progress = clamp01(state.phaseTimer / ROAD_GIANT_PASS_DURATION_SEC);
    // Keep striding steadily into the deep woods until it disappears
    const speed = lerp(3.1, 4.4, smoothstep01(progress));
    state.monsterX += ux * speed * dt;
    state.monsterZ += uz * speed * dt;
    state.walkPhase += dt * lerp(3.1, 3.8, progress);

    state.stepCueAccum += dt * 1.1;
    if (state.stepCueAccum >= 1 && progress < 0.85) {
      state.stepCueAccum -= 1;
      out.events.push('play_step');
    }

    state.showWarning = state.phaseTimer < 0.75;
    state.opacityFade = progress > 0.72 ? 1 - clamp01((progress - 0.72) / 0.28) : 1;

    // Track the towering monster smoothly across the road until it vanishes in the forest
    const trackWeight =
      progress < 0.16
        ? smoothstep01(progress / 0.16)
        : progress > 0.84
        ? 1 - smoothstep01((progress - 0.84) / 0.16)
        : 1;

    const camX = state.camStartX;
    const camY = state.camStartY;
    const camZ = state.camStartZ;
    const targetLookX = state.monsterX;
    const targetLookY = camY + 8.6;
    const targetLookZ = state.monsterZ;

    // Blend look target from player's initial forward view to the passing giant
    const origFwdX = -Math.sin(state.camStartYaw) * Math.cos(state.camStartPitch);
    const origFwdY = Math.sin(state.camStartPitch);
    const origFwdZ = -Math.cos(state.camStartYaw) * Math.cos(state.camStartPitch);
    const origLookX = camX + origFwdX * 18;
    const origLookY = camY + origFwdY * 18;
    const origLookZ = camZ + origFwdZ * 18;

    out.camPosX = camX;
    out.camPosY = camY;
    out.camPosZ = camZ;
    out.camLookX = lerp(origLookX, targetLookX, trackWeight);
    out.camLookY = lerp(origLookY, targetLookY, trackWeight);
    out.camLookZ = lerp(origLookZ, targetLookZ, trackWeight);

    if (state.phaseTimer >= ROAD_GIANT_PASS_DURATION_SEC) {
      // Return control cleanly facing toward where the creature vanished (or restored look)
      const lookDx = targetLookX - camX;
      const lookDz = targetLookZ - camZ;
      const lookDy = targetLookY - camY;
      const horiz = Math.hypot(lookDx, lookDz) || 1;
      const finalYaw = Math.atan2(-lookDx, -lookDz);
      const finalPitch = Math.atan2(lookDy, horiz);
      out.restoreYaw = lerp(state.camStartYaw, finalYaw, 0.25);
      out.restorePitch = Math.max(-0.6, Math.min(0.6, lerp(state.camStartPitch, finalPitch, 0.15)));
      state.phase = 'idle';
      state.showWarning = false;
      state.blackoutScreen = false;
      state.opacityFade = 1;
      out.lockPlayerControl = false;
      out.overrideCamera = false;
      out.events.push('pass_completed');
    }

    return out;
  }

  // phase === 'crush_cutscene'
  const prevStage = state.crushStage;
  state.phaseTimer += dt;
  out.lockPlayerControl = true;
  out.overrideCamera = true;

  const t = state.phaseTimer;
  const toPlayerX = state.playerHoldX - state.monsterX;
  const toPlayerZ = state.playerHoldZ - state.monsterZ;
  const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);
  const desiredYawToPlayer = Math.atan2(toPlayerX, toPlayerZ);

  if (t < CRUSH_NOTICE_END_SEC) {
    state.crushStage = 'notice';
    const sub = smoothstep01(t / CRUSH_NOTICE_END_SEC);
    const yawDiff = normalizeAngle(desiredYawToPlayer - state.monsterYaw);
    state.headLookYawOffset = lerp(0, yawDiff * 0.85, sub);
    state.headLookPitch = lerp(0, 0.38, sub);
    state.monsterYaw = state.monsterYaw + yawDiff * clamp01(dt * 3.8);
    state.eyeAlertGlow = lerp(0.35, 1.0, sub);
    state.footLiftProgress = 0;
    state.footStompOffsetY = 0;
    state.showWarning = t < 0.45;
    state.blackoutScreen = false;
  } else if (t < CRUSH_STRIDE_END_SEC) {
    state.crushStage = 'stride_in';
    const sub = smoothstep01((t - CRUSH_NOTICE_END_SEC) / (CRUSH_STRIDE_END_SEC - CRUSH_NOTICE_END_SEC));
    const yawDiff = normalizeAngle(desiredYawToPlayer - state.monsterYaw);
    state.monsterYaw += yawDiff * clamp01(dt * 8.5);
    state.headLookYawOffset = lerp(state.headLookYawOffset, 0, clamp01(dt * 8));
    state.headLookPitch = 0.45;
    state.eyeAlertGlow = 1;
    state.showWarning = false;
    state.blackoutScreen = false;

    const stopDist = 2.45;
    if (distToPlayer > stopDist) {
      const stepSpeed = Math.min((distToPlayer - stopDist) / Math.max(0.12, CRUSH_STRIDE_END_SEC - t), 16.5);
      const ux = toPlayerX / (distToPlayer || 1);
      const uz = toPlayerZ / (distToPlayer || 1);
      state.monsterX += ux * stepSpeed * dt;
      state.monsterZ += uz * stepSpeed * dt;
    }
    state.walkPhase += dt * 7.5;
    state.stepCueAccum += dt * 2.1;
    if (state.stepCueAccum >= 1) {
      state.stepCueAccum -= 1;
      out.events.push('play_step');
    }
    state.footLiftProgress = sub * 0.15;
  } else if (t < CRUSH_LIFT_END_SEC) {
    state.crushStage = 'foot_lift';
    const sub = smoothstep01((t - CRUSH_STRIDE_END_SEC) / (CRUSH_LIFT_END_SEC - CRUSH_STRIDE_END_SEC));
    const yawDiff = normalizeAngle(desiredYawToPlayer - state.monsterYaw);
    state.monsterYaw += yawDiff * clamp01(dt * 10);
    state.headLookYawOffset = 0;
    state.headLookPitch = 0.56;
    state.eyeAlertGlow = 1;
    state.footLiftProgress = lerp(0.15, 1.0, sub);
    state.footStompOffsetY = 0;
    state.showWarning = false;
    state.blackoutScreen = false;
  } else if (t < CRUSH_IMPACT_SEC) {
    state.crushStage = 'stomp_down';
    const rawSub = clamp01((t - CRUSH_LIFT_END_SEC) / (CRUSH_IMPACT_SEC - CRUSH_LIFT_END_SEC));
    const slamEase = rawSub * rawSub * rawSub;
    state.footLiftProgress = lerp(1.0, 0.0, slamEase);
    state.footStompOffsetY = lerp(0.0, 0.65, slamEase);
    state.headLookPitch = 0.65;
    state.eyeAlertGlow = 1;
    state.showWarning = false;
    state.blackoutScreen = false;
  } else {
    state.crushStage = 'impact_blackout';
    state.footLiftProgress = 0;
    state.footStompOffsetY = 0.65;
    state.showWarning = false;
    state.blackoutScreen = true;
    if (prevStage !== 'impact_blackout') {
      out.events.push('play_impact');
    }
  }

  // Camera framing for crush cutscene: look up at the looming giant & its descending foot
  const camX = state.playerHoldX;
  const camY = state.camStartY;
  const camZ = state.playerHoldZ;

  const headTargetY = camY + 13.8;
  const raisedFootY = camY + lerp(1.5, 4.6, state.footLiftProgress);
  const lookBiasToFoot =
    state.crushStage === 'foot_lift' || state.crushStage === 'stomp_down'
      ? smoothstep01((t - CRUSH_STRIDE_END_SEC) / (CRUSH_LIFT_END_SEC - CRUSH_STRIDE_END_SEC)) * 0.65
      : 0;

  const targetLookX = lerp(state.monsterX, (state.monsterX + camX) * 0.5, lookBiasToFoot);
  const targetLookY = lerp(headTargetY, raisedFootY, lookBiasToFoot);
  const targetLookZ = lerp(state.monsterZ, (state.monsterZ + camZ) * 0.5, lookBiasToFoot);

  const camBlend = smoothstep01(t / 0.42);
  const origFwdX = -Math.sin(state.camStartYaw) * Math.cos(state.camStartPitch);
  const origFwdY = Math.sin(state.camStartPitch);
  const origFwdZ = -Math.cos(state.camStartYaw) * Math.cos(state.camStartPitch);

  out.camPosX = camX;
  out.camPosY = camY;
  out.camPosZ = camZ;
  out.camLookX = lerp(camX + origFwdX * 16, targetLookX, camBlend);
  out.camLookY = lerp(camY + origFwdY * 16, targetLookY, camBlend);
  out.camLookZ = lerp(camZ + origFwdZ * 16, targetLookZ, camBlend);

  if (t >= CRUSH_TOTAL_END_SEC) {
    out.events.push('trigger_death_restart');
  }

  return out;
}
