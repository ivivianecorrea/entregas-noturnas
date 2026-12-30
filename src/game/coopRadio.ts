import { CABIN_CENTER } from './physics';
import { TOWN_A, TOWN_B, TOWN_C } from './townLayout';

export type CoopRadioSignalState = 'strong' | 'weak' | 'no_signal';

export interface CoopRadioTower {
  x: number;
  z: number;
  fullSignalRadius: number;
  noSignalRadius: number;
}

export const COOP_RADIO_TOWERS: readonly CoopRadioTower[] = [
  // Cabin home relay
  { x: CABIN_CENTER.x, z: CABIN_CENTER.z, fullSignalRadius: 46, noSignalRadius: 82 },
  // Village relays in all 3 towns
  { x: TOWN_A.x, z: TOWN_A.z, fullSignalRadius: 50, noSignalRadius: 88 },
  { x: TOWN_B.x, z: TOWN_B.z, fullSignalRadius: 50, noSignalRadius: 88 },
  { x: TOWN_C.x, z: TOWN_C.z, fullSignalRadius: 50, noSignalRadius: 88 },
];

export const COOP_VOICE_NEAR_DIST = 9;
export const COOP_VOICE_MAX_DIST = 68;
export const COOP_VOICE_MIN_AUDIBLE_GAIN = 0.06;

export interface CoopRadioLinkSnapshot {
  distance: number;
  localSignal: number;
  remoteSignal: number;
  signal: number;
  state: CoopRadioSignalState;
  voiceGain: number;
  staticGain: number;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v) || v <= 0) return 0;
  return v >= 1 ? 1 : v;
}

/**
 * Returns radio reception strength [0..1] at world position (x, z)
 * relative to the cabin and village relays. Deep forest areas far from
 * civilization drop smoothly to 0 (SEM SINAL).
 */
export function computeRadioSignalAt(x: number, z: number): number {
  let best = 0;
  for (let i = 0; i < COOP_RADIO_TOWERS.length; i++) {
    const tower = COOP_RADIO_TOWERS[i];
    const dist = Math.hypot(x - tower.x, z - tower.z);
    if (dist <= tower.fullSignalRadius) return 1;
    if (dist < tower.noSignalRadius) {
      const t = 1 - (dist - tower.fullSignalRadius) / (tower.noSignalRadius - tower.fullSignalRadius);
      // Smoothstep curve for natural signal fringe fade
      const smooth = t * t * (3 - 2 * t);
      if (smooth > best) best = smooth;
    }
  }
  return clamp01(best);
}

/**
 * Computes combined link clarity, signal badge state, proximity-attenuated voice gain,
 * and subtle static bed volume between the two co-op players.
 */
export function computeCoopRadioLink(
  localX: number,
  localZ: number,
  remoteX: number,
  remoteZ: number
): CoopRadioLinkSnapshot {
  const distance = Math.hypot(remoteX - localX, remoteZ - localZ);
  const localSignal = computeRadioSignalAt(localX, localZ);
  const remoteSignal = computeRadioSignalAt(remoteX, remoteZ);

  // Players standing right next to each other can still talk directly across the trail
  const directProximity = distance <= 16 ? 1 - Math.max(0, (distance - 6) / 10) : 0;
  const towerSignal = Math.min(localSignal, remoteSignal);
  const signal = clamp01(Math.max(towerSignal, directProximity));

  let state: CoopRadioSignalState = 'strong';
  if (signal < 0.08) {
    state = 'no_signal';
  } else if (signal < 0.62) {
    state = 'weak';
  }

  // Smooth proximity curve: full clarity <= 9m, softer further away, quiet at max range
  let distAtten = 1;
  if (distance > COOP_VOICE_NEAR_DIST) {
    const t = Math.min(
      1,
      (distance - COOP_VOICE_NEAR_DIST) / (COOP_VOICE_MAX_DIST - COOP_VOICE_NEAR_DIST)
    );
    const curved = Math.pow(1 - t, 1.35);
    distAtten = COOP_VOICE_MIN_AUDIBLE_GAIN + (1 - COOP_VOICE_MIN_AUDIBLE_GAIN) * curved;
  }

  const voiceGain = state === 'no_signal' ? 0 : clamp01(distAtten * (0.28 + 0.72 * signal));
  // Subtle hiss only when weak or briefly fading into dead zone (never harsh)
  const staticGain =
    state === 'strong'
      ? 0.004
      : state === 'weak'
      ? 0.012 + (1 - signal) * 0.032
      : 0.022;

  return {
    distance,
    localSignal,
    remoteSignal,
    signal,
    state,
    voiceGain,
    staticGain,
  };
}

/**
 * Web Audio pipeline that adds a crisp, clearly intelligible walkie-talkie filter
 * (gentle bandpass + soft compression + subtle distance/signal attenuation + roger chirp).
 */
export class CoopRadioVoiceEngine {
  private ctx: AudioContext | null = null;
  private remoteSource: MediaStreamAudioSourceNode | null = null;
  private hiddenAudioEl: HTMLAudioElement | null = null;
  private voiceGainNode: GainNode | null = null;
  private staticGainNode: GainNode | null = null;
  private staticSource: AudioBufferSourceNode | null = null;
  private highpass: BiquadFilterNode | null = null;
  private lowpass: BiquadFilterNode | null = null;
  private lastLinkState: CoopRadioSignalState = 'strong';
  private active = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureGraph(ctx: AudioContext) {
    if (this.voiceGainNode && this.highpass && this.lowpass && this.staticGainNode) return;

    // Gentle, intelligible radio voice chain (preserves speech clarity 340Hz..3400Hz)
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 340;
    hp.Q.value = 0.7;

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 1650;
    presence.Q.value = 1.0;
    presence.gain.value = 3.5;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3400;
    lp.Q.value = 0.75;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -24;
    comp.knee.value = 18;
    comp.ratio.value = 4.5;
    comp.attack.value = 0.008;
    comp.release.value = 0.14;

    const vGain = ctx.createGain();
    vGain.gain.value = 0;

    hp.connect(presence);
    presence.connect(lp);
    lp.connect(comp);
    comp.connect(vGain);
    vGain.connect(ctx.destination);

    // Subtle looping filtered noise hiss for radio texture in weak/dead zones
    const len = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    const noiseBp = ctx.createBiquadFilter();
    noiseBp.type = 'bandpass';
    noiseBp.frequency.value = 1950;
    noiseBp.Q.value = 1.1;

    const sGain = ctx.createGain();
    sGain.gain.value = 0;

    noiseSrc.connect(noiseBp);
    noiseBp.connect(sGain);
    sGain.connect(ctx.destination);
    noiseSrc.start();

    this.highpass = hp;
    this.lowpass = lp;
    this.voiceGainNode = vGain;
    this.staticGainNode = sGain;
    this.staticSource = noiseSrc;
  }

  public attachRemoteStream(stream: MediaStream): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureGraph(ctx);

    // Chromium requires attaching WebRTC remote streams to an audio element to start decoding
    if (typeof document !== 'undefined') {
      if (!this.hiddenAudioEl) {
        this.hiddenAudioEl = document.createElement('audio');
        this.hiddenAudioEl.autoplay = true;
        this.hiddenAudioEl.muted = true;
      }
      this.hiddenAudioEl.srcObject = stream;
      this.hiddenAudioEl.play().catch(() => {});
    }

    if (this.remoteSource) {
      try {
        this.remoteSource.disconnect();
      } catch {
        // noop
      }
      this.remoteSource = null;
    }
    this.remoteSource = ctx.createMediaStreamSource(stream);
    this.remoteSource.connect(this.highpass!);
    this.active = true;
    this.playChirp('connect');
  }

  public updateLink(link: CoopRadioLinkSnapshot, radioEnabled: boolean): void {
    if (!this.ctx || !this.voiceGainNode || !this.staticGainNode || !this.lowpass) return;
    const now = this.ctx.currentTime;
    const targetVoice = radioEnabled && this.active ? link.voiceGain : 0;
    const targetStatic = radioEnabled && this.active ? link.staticGain : 0;
    // Slightly narrower lowpass when signal degrades (still legible)
    const targetCutoff = link.state === 'strong' ? 3400 : link.state === 'weak' ? 2450 : 1500;

    this.voiceGainNode.gain.setTargetAtTime(targetVoice, now, 0.08);
    this.staticGainNode.gain.setTargetAtTime(targetStatic, now, 0.14);
    this.lowpass.frequency.setTargetAtTime(targetCutoff, now, 0.12);

    if (radioEnabled && this.active && link.state !== this.lastLinkState) {
      if (link.state === 'no_signal') {
        this.playChirp('lost');
      } else if (this.lastLinkState === 'no_signal') {
        this.playChirp('connect');
      }
    }
    this.lastLinkState = link.state;
  }

  public playChirp(kind: 'connect' | 'tx' | 'lost'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    if (kind === 'connect') {
      osc.frequency.setValueAtTime(1040, now);
      osc.frequency.setValueAtTime(1480, now + 0.045);
    } else if (kind === 'lost') {
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.setValueAtTime(420, now + 0.06);
    } else {
      osc.frequency.setValueAtTime(1320, now);
    }
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + (kind === 'tx' ? 0.06 : 0.13));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public detach(): void {
    this.active = false;
    if (this.remoteSource) {
      try {
        this.remoteSource.disconnect();
      } catch {
        // noop
      }
      this.remoteSource = null;
    }
    if (this.hiddenAudioEl) {
      this.hiddenAudioEl.srcObject = null;
    }
    if (this.ctx && this.voiceGainNode && this.staticGainNode) {
      const now = this.ctx.currentTime;
      this.voiceGainNode.gain.setTargetAtTime(0, now, 0.05);
      this.staticGainNode.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  public dispose(): void {
    this.detach();
    if (this.staticSource) {
      try {
        this.staticSource.stop();
        this.staticSource.disconnect();
      } catch {
        // noop
      }
      this.staticSource = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.voiceGainNode = null;
    this.staticGainNode = null;
    this.highpass = null;
    this.lowpass = null;
    this.hiddenAudioEl = null;
  }
}
