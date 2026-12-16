import { TOWN_A, TOWN_B, TOWN_C } from './alchemy';
import type { GameLanguage } from './i18n';
import { sampleLakeStateAt } from './lakes';
import { distanceToAnyRoad } from './routes';

export const WOOD_SHED_POS = { x: 4.55, z: 1.75 } as const;
export const CABIN_HEARTH_INTERACT_POS = { x: -2.62, y: 0.48, z: -1.82 } as const;

export const MAX_CARRIED_STICKS = 12;
export const MAX_WOOD_SHED_STICKS = 16;
export const INITIAL_WOOD_SHED_STICKS = 3;
export const INITIAL_HEARTH_FUEL = 2.0;
export const MAX_HEARTH_FUEL = 6.0;
export const HEARTH_FUEL_BURN_PER_GAME_HOUR = 0.085;
export const HEARTH_OVERNIGHT_FUEL_COST = 1.0;
export const HEARTH_REST_DUSK_FUEL_COST = 0.25;
export const FOREST_STICK_COUNT = 112;
export const FOREST_STICK_DAILY_REPLENISH_COUNT = 12;

export interface CabinFireState {
  sticksCarried: number;
  shedSticks: number;
  hearthFuel: number;
  hearthLit: boolean;
  harvestedStickIds: string[];
}

export interface ForestStickSpawn {
  id: string;
  x: number;
  z: number;
  rotY: number;
  variant: 0 | 1 | 2;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function createInitialCabinFireState(): CabinFireState {
  return {
    sticksCarried: 0,
    shedSticks: INITIAL_WOOD_SHED_STICKS,
    hearthFuel: INITIAL_HEARTH_FUEL,
    hearthLit: true,
    harvestedStickIds: [],
  };
}

export function sanitizeCabinFireState(raw: unknown): CabinFireState {
  const def = createInitialCabinFireState();
  if (typeof raw !== 'object' || raw === null) return def;
  const src = raw as Partial<CabinFireState>;
  const sticksCarried =
    typeof src.sticksCarried === 'number' && Number.isFinite(src.sticksCarried)
      ? Math.floor(clamp(src.sticksCarried, 0, MAX_CARRIED_STICKS))
      : def.sticksCarried;
  const shedSticks =
    typeof src.shedSticks === 'number' && Number.isFinite(src.shedSticks)
      ? Math.floor(clamp(src.shedSticks, 0, MAX_WOOD_SHED_STICKS))
      : def.shedSticks;
  const hearthFuel =
    typeof src.hearthFuel === 'number' && Number.isFinite(src.hearthFuel)
      ? Number(clamp(src.hearthFuel, 0, MAX_HEARTH_FUEL).toFixed(3))
      : def.hearthFuel;
  const hearthLit = hearthFuel > 0.001 && src.hearthLit !== false;
  const harvestedStickIds = Array.isArray(src.harvestedStickIds)
    ? Array.from(
        new Set(
          src.harvestedStickIds.filter(
            (id): id is string => typeof id === 'string' && id.startsWith('stick_')
          )
        )
      ).slice(0, FOREST_STICK_COUNT)
    : [];

  return {
    sticksCarried,
    shedSticks,
    hearthFuel: hearthLit ? Math.max(0.01, hearthFuel) : 0,
    hearthLit,
    harvestedStickIds,
  };
}

export function isCabinHearthLit(state: Pick<CabinFireState, 'hearthLit' | 'hearthFuel'>): boolean {
  return Boolean(state.hearthLit) && state.hearthFuel > 0.001;
}

export function canCauldronHeat(state: Pick<CabinFireState, 'hearthLit' | 'hearthFuel'>): boolean {
  return isCabinHearthLit(state);
}

export function collectForestStick(
  state: CabinFireState,
  stickId: string,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  nextState: CabinFireState;
  message: string;
} {
  const en = lang === 'en';
  if (state.harvestedStickIds.includes(stickId)) {
    return {
      ok: false,
      nextState: state,
      message: en ? 'Stick already collected.' : 'Graveto já coletado.',
    };
  }
  if (state.sticksCarried >= MAX_CARRIED_STICKS) {
    return {
      ok: false,
      nextState: state,
      message: en
        ? `Stick bundle full (${state.sticksCarried}/${MAX_CARRIED_STICKS})! Store them in the Cabin Wood Shed.`
        : `Feixe de gravetos cheio (${state.sticksCarried}/${MAX_CARRIED_STICKS})! Guarde no Armazém de Madeira da cabana.`,
    };
  }
  const nextCarried = state.sticksCarried + 1;
  return {
    ok: true,
    nextState: {
      ...state,
      sticksCarried: nextCarried,
      harvestedStickIds: [...state.harvestedStickIds, stickId],
    },
    message: en
      ? `+1 Firewood Stick (${nextCarried}/${MAX_CARRIED_STICKS}) — store in the Wood Shed beside the cabin.`
      : `+1 Graveto coletado (${nextCarried}/${MAX_CARRIED_STICKS}) — guarde no Armazém de Madeira da cabana.`,
  };
}

export function depositSticksToShed(
  state: CabinFireState,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  deposited: number;
  nextState: CabinFireState;
  message: string;
} {
  const en = lang === 'en';
  if (state.sticksCarried <= 0) {
    return {
      ok: false,
      deposited: 0,
      nextState: state,
      message: en
        ? 'No sticks in hand — gather fallen sticks in the forest.'
        : 'Sem gravetos com você — colete gravetos caídos na floresta.',
    };
  }
  const space = Math.max(0, MAX_WOOD_SHED_STICKS - state.shedSticks);
  if (space <= 0) {
    return {
      ok: false,
      deposited: 0,
      nextState: state,
      message: en
        ? `Wood Shed is full (${state.shedSticks}/${MAX_WOOD_SHED_STICKS} sticks)!`
        : `Armazém de Madeira cheio (${state.shedSticks}/${MAX_WOOD_SHED_STICKS} gravetos)!`,
    };
  }
  const deposited = Math.min(space, state.sticksCarried);
  const nextShed = state.shedSticks + deposited;
  const nextCarried = state.sticksCarried - deposited;
  return {
    ok: true,
    deposited,
    nextState: {
      ...state,
      sticksCarried: nextCarried,
      shedSticks: nextShed,
    },
    message: en
      ? `Stored +${deposited} stick(s) in the Wood Shed (${nextShed}/${MAX_WOOD_SHED_STICKS}).`
      : `Guardou +${deposited} graveto(s) no Armazém de Madeira (${nextShed}/${MAX_WOOD_SHED_STICKS}).`,
  };
}

export function withdrawStickFromShed(
  state: CabinFireState,
  amount = 1,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  withdrawn: number;
  nextState: CabinFireState;
  message: string;
} {
  const en = lang === 'en';
  if (state.shedSticks <= 0) {
    return {
      ok: false,
      withdrawn: 0,
      nextState: state,
      message: en
        ? 'Wood Shed is empty! Explore the forest to gather sticks.'
        : 'Armazém de Madeira vazio! Explore a floresta para coletar gravetos.',
    };
  }
  const space = Math.max(0, MAX_CARRIED_STICKS - state.sticksCarried);
  if (space <= 0) {
    return {
      ok: false,
      withdrawn: 0,
      nextState: state,
      message: en
        ? `You already carry the max sticks (${state.sticksCarried}/${MAX_CARRIED_STICKS}).`
        : `Você já carrega o máximo de gravetos (${state.sticksCarried}/${MAX_CARRIED_STICKS}).`,
    };
  }
  const withdrawn = Math.min(space, state.shedSticks, Math.max(1, Math.floor(amount)));
  const nextShed = state.shedSticks - withdrawn;
  const nextCarried = state.sticksCarried + withdrawn;
  return {
    ok: true,
    withdrawn,
    nextState: {
      ...state,
      sticksCarried: nextCarried,
      shedSticks: nextShed,
    },
    message: en
      ? `Took ${withdrawn} stick(s) from the Wood Shed (${nextShed} left stored).`
      : `Pegou ${withdrawn} graveto(s) do Armazém (${nextShed} restante(s)).`,
  };
}

export function feedCabinHearth(
  state: CabinFireState,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  relit: boolean;
  source: 'carried' | 'shed' | 'none';
  nextState: CabinFireState;
  message: string;
} {
  const en = lang === 'en';
  const wasLit = isCabinHearthLit(state);
  if (wasLit && state.hearthFuel >= MAX_HEARTH_FUEL - 0.05) {
    return {
      ok: false,
      relit: false,
      source: 'none',
      nextState: state,
      message: en
        ? 'The hearth fire is already roaring at full capacity!'
        : 'A fogueira da cabana já está bem alimentada no máximo!',
    };
  }

  let nextCarried = state.sticksCarried;
  let nextShed = state.shedSticks;
  let source: 'carried' | 'shed' = 'carried';
  if (nextCarried > 0) {
    nextCarried -= 1;
    source = 'carried';
  } else if (nextShed > 0) {
    nextShed -= 1;
    source = 'shed';
  } else {
    return {
      ok: false,
      relit: false,
      source: 'none',
      nextState: state,
      message: en
        ? 'Out of sticks! Gather sticks in the forest to relight the cabin hearth.'
        : 'Sem gravetos! Colete gravetos na floresta para manter a fogueira da cabana acesa.',
    };
  }

  const nextFuel = Math.min(MAX_HEARTH_FUEL, state.hearthFuel + 1.0);
  const relit = !wasLit;
  return {
    ok: true,
    relit,
    source,
    nextState: {
      ...state,
      sticksCarried: nextCarried,
      shedSticks: nextShed,
      hearthFuel: Number(nextFuel.toFixed(3)),
      hearthLit: true,
    },
    message: relit
      ? en
        ? source === 'shed'
          ? 'Relit the cabin hearth using 1 stick from the Wood Shed! Cauldron is heating again.'
          : 'Relit the cabin hearth! The cabin warms up and the cauldron can heat again.'
        : source === 'shed'
        ? 'Fogueira reacendida usando 1 graveto do Armazém! O caldeirão voltou a esquentar.'
        : 'Fogueira reacendida! A cabana esquenta e o caldeirão voltou a funcionar.'
      : en
      ? `Added 1 stick to the hearth (${Math.ceil(nextFuel)}/${MAX_HEARTH_FUEL} fuel).`
      : `Adicionou 1 graveto à fogueira (${Math.ceil(nextFuel)}/${MAX_HEARTH_FUEL} lenha).`,
  };
}

export function stepCabinHearthFuel(
  state: CabinFireState,
  dtGameHours: number
): {
  nextState: CabinFireState;
  autoConsumedFromShed: number;
  extinguishedNow: boolean;
} {
  if (!isCabinHearthLit(state)) {
    return {
      nextState: state.hearthLit || state.hearthFuel > 0 ? { ...state, hearthFuel: 0, hearthLit: false } : state,
      autoConsumedFromShed: 0,
      extinguishedNow: false,
    };
  }
  const safeHours = Math.max(0, dtGameHours);
  let fuel = state.hearthFuel - safeHours * HEARTH_FUEL_BURN_PER_GAME_HOUR;
  let shed = state.shedSticks;
  let autoConsumedFromShed = 0;

  while (fuel <= 0 && shed > 0) {
    shed -= 1;
    fuel += 1.0;
    autoConsumedFromShed += 1;
  }

  if (fuel <= 0) {
    return {
      nextState: {
        ...state,
        shedSticks: shed,
        hearthFuel: 0,
        hearthLit: false,
      },
      autoConsumedFromShed,
      extinguishedNow: true,
    };
  }

  return {
    nextState: {
      ...state,
      shedSticks: shed,
      hearthFuel: Number(clamp(fuel, 0, MAX_HEARTH_FUEL).toFixed(4)),
      hearthLit: true,
    },
    autoConsumedFromShed,
    extinguishedNow: false,
  };
}

export function advanceCabinFireNight(
  state: CabinFireState,
  fuelCost = HEARTH_OVERNIGHT_FUEL_COST,
  maxReplenish = FOREST_STICK_DAILY_REPLENISH_COUNT
): {
  nextState: CabinFireState;
  extinguished: boolean;
  replenishedCount: number;
} {
  let fuel = isCabinHearthLit(state) ? state.hearthFuel - Math.max(0, fuelCost) : 0;
  let shed = state.shedSticks;

  while (fuel <= 0 && shed > 0) {
    shed -= 1;
    fuel += 1.0;
  }

  const lit = fuel > 0.001;
  const prevHarvested = state.harvestedStickIds;
  const replenishCount = Math.min(Math.max(0, Math.floor(maxReplenish)), prevHarvested.length);
  const nextHarvested = replenishCount > 0 ? prevHarvested.slice(replenishCount) : prevHarvested;

  return {
    nextState: {
      ...state,
      shedSticks: shed,
      hearthFuel: lit ? Number(clamp(fuel, 0.01, MAX_HEARTH_FUEL).toFixed(3)) : 0,
      hearthLit: lit,
      harvestedStickIds: nextHarvested,
    },
    extinguished: !lit,
    replenishedCount: replenishCount,
  };
}

const CABIN_GARDEN_BED_CENTERS: ReadonlyArray<{ x: number; z: number }> = [
  { x: -4.2, z: 6.4 },
  { x: 4.2, z: 6.4 },
  { x: -4.6, z: 9.8 },
  { x: 4.6, z: 9.8 },
  { x: -7.1, z: 6.6 },
  { x: 7.1, z: 6.6 },
];

function isBlockedByCabinYardProp(x: number, z: number): boolean {
  // Inside cabin walls + porch margin
  if (Math.abs(x) < 5.0 && Math.abs(z) < 4.8) return true;
  // Front doorway walkway toward pier
  if (Math.abs(x) < 2.2 && z > 3.2 && z < 11.0) return true;
  // Pier & dragonfly area
  if (Math.abs(x) < 3.2 && z >= 10.0 && z <= 18.2) return true;
  // Water well (west side)
  if (Math.hypot(x + 5.85, z - 0.25) < 2.3) return true;
  // Wood shed (east side)
  if (Math.hypot(x - WOOD_SHED_POS.x, z - WOOD_SHED_POS.z) < 2.3) return true;
  // All 6 garden beds
  for (const bed of CABIN_GARDEN_BED_CENTERS) {
    if (Math.hypot(x - bed.x, z - bed.z) < 2.15) return true;
  }
  return false;
}

export function generateForestStickSpawns(seedInit = 5150): ForestStickSpawn[] {
  let seed = (seedInit >>> 0) || 5150;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const townCenters = [TOWN_A, TOWN_B, TOWN_C];
  const spawns: ForestStickSpawn[] = [];

  const rings: Array<{ count: number; minR: number; maxR: number; minSpacing: number }> = [
    // Cabin yard & immediate clearing: easy-to-spot firewood right around the house
    { count: 16, minR: 6.2, maxR: 18.0, minSpacing: 3.4 },
    // Near forest surrounding cabin & trails
    { count: 32, minR: 18.0, maxR: 68, minSpacing: 5.2 },
    // Mid forest exploration band
    { count: 36, minR: 68, maxR: 165, minSpacing: 6.5 },
    // Outer forest perimeter
    { count: FOREST_STICK_COUNT - 84, minR: 165, maxR: 300, minSpacing: 7.5 },
  ];

  let idx = 0;
  for (const ring of rings) {
    let placed = 0;
    for (let attempt = 0; attempt < 1800 && placed < ring.count; attempt++) {
      const ang = rand() * Math.PI * 2;
      const dist = ring.minR + Math.sqrt(rand()) * (ring.maxR - ring.minR);
      const x = Number((Math.cos(ang) * dist).toFixed(2));
      const z = Number((Math.sin(ang) * dist).toFixed(2));

      if (isBlockedByCabinYardProp(x, z)) continue;
      if (distanceToAnyRoad(x, z) < 2.25) continue;
      if (sampleLakeStateAt(x, z).inLake) continue;
      if (townCenters.some((t) => Math.hypot(x - t.x, z - t.z) < 46)) continue;
      if (spawns.some((s) => Math.hypot(x - s.x, z - s.z) < ring.minSpacing)) continue;

      idx += 1;
      placed += 1;
      spawns.push({
        id: `stick_${idx}`,
        x,
        z,
        rotY: Number((rand() * Math.PI * 2).toFixed(3)),
        variant: (idx % 3) as 0 | 1 | 2,
      });
    }
  }

  return spawns;
}
