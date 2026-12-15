import { INGREDIENT_NAMES } from './alchemy';
import { MAX_WATERING_CAN_WATER } from './dragonflyCare';
import { getIngredientName, type GameLanguage } from './i18n';
import type { GardenBedStatus, PlantIngredientId } from './types';

export const GARDEN_DRY_GROWTH_DAYS = 3;
export const GARDEN_WATERED_GROWTH_DAYS = 2;
export const GARDEN_GROWTH_NIGHTS = GARDEN_WATERED_GROWTH_DAYS;

// Sistema de canteiros: início com 2 desbloqueados e upgrades progressivos até 6 (6º canteiro = 500 moedas)
export const INITIAL_UNLOCKED_GARDEN_BEDS = 2;
export const MAX_GARDEN_BEDS = 6;
export const GARDEN_BED_UPGRADE_COSTS = [120, 220, 340, 500] as const;

export function isGardenBedUnlocked(bed: Pick<GardenBedStatus, 'unlocked'>): boolean {
  return bed.unlocked !== false;
}

export function getUnlockedGardenBedCount(beds: ReadonlyArray<GardenBedStatus>): number {
  let count = 0;
  for (const b of beds) {
    if (isGardenBedUnlocked(b)) count += 1;
  }
  return count;
}

export function getNextGardenBedUpgradeCost(unlockedCount: number): number | null {
  if (unlockedCount >= MAX_GARDEN_BEDS) return null;
  const stepIdx = Math.max(0, Math.min(GARDEN_BED_UPGRADE_COSTS.length - 1, unlockedCount - INITIAL_UNLOCKED_GARDEN_BEDS));
  return GARDEN_BED_UPGRADE_COSTS[stepIdx];
}

export function createInitialGardenBeds(): GardenBedStatus[] {
  return [
    {
      id: 'bed-orvalho',
      unlocked: true,
      stage: 'ready',
      ingredientId: 'flor_orvalho',
      watered: false,
      nightsRemaining: 0,
    },
    {
      id: 'bed-vidro',
      unlocked: true,
      stage: 'ready',
      ingredientId: 'cogumelo_vidro',
      watered: false,
      nightsRemaining: 0,
    },
    {
      id: 'bed-cinza',
      unlocked: false,
      stage: 'empty',
      ingredientId: null,
      watered: false,
      nightsRemaining: 0,
    },
    {
      id: 'bed-livre',
      unlocked: false,
      stage: 'empty',
      ingredientId: null,
      watered: false,
      nightsRemaining: 0,
    },
    {
      id: 'bed-campo',
      unlocked: false,
      stage: 'empty',
      ingredientId: null,
      watered: false,
      nightsRemaining: 0,
    },
    {
      id: 'bed-agua',
      unlocked: false,
      stage: 'empty',
      ingredientId: null,
      watered: false,
      nightsRemaining: 0,
    },
  ];
}

export function purchaseGardenBedUnlock(
  beds: GardenBedStatus[],
  bedId: string,
  barkCoins: number,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  cost: number;
  unlockedNumber: number;
  nextBarkCoins: number;
  message: string;
} {
  const en = lang === 'en';
  const bed = beds.find((b) => b.id === bedId);
  const currentUnlocked = getUnlockedGardenBedCount(beds);
  const cost = getNextGardenBedUpgradeCost(currentUnlocked) ?? GARDEN_BED_UPGRADE_COSTS[GARDEN_BED_UPGRADE_COSTS.length - 1];

  if (!bed) {
    return {
      ok: false,
      cost,
      unlockedNumber: currentUnlocked,
      nextBarkCoins: barkCoins,
      message: en ? 'Garden bed not found.' : 'Canteiro não encontrado.',
    };
  }
  if (isGardenBedUnlocked(bed)) {
    return {
      ok: false,
      cost: 0,
      unlockedNumber: currentUnlocked,
      nextBarkCoins: barkCoins,
      message: en ? 'This garden bed is already unlocked.' : 'Este canteiro já está desbloqueado.',
    };
  }
  const targetNumber = Math.min(MAX_GARDEN_BEDS, currentUnlocked + 1);
  if (barkCoins < cost) {
    return {
      ok: false,
      cost,
      unlockedNumber: currentUnlocked,
      nextBarkCoins: barkCoins,
      message: en
        ? `Need ${cost} coins to unlock Garden Bed #${targetNumber}/${MAX_GARDEN_BEDS}.`
        : `São necessárias ${cost} moedas para liberar o ${targetNumber}º Canteiro (${targetNumber}/${MAX_GARDEN_BEDS}).`,
    };
  }

  bed.unlocked = true;
  bed.stage = 'empty';
  bed.ingredientId = null;
  bed.watered = false;
  bed.nightsRemaining = 0;

  return {
    ok: true,
    cost,
    unlockedNumber: targetNumber,
    nextBarkCoins: barkCoins - cost,
    message: en
      ? `Garden Bed #${targetNumber}/${MAX_GARDEN_BEDS} unlocked (-${cost} coins)! Ready to plant flowers & herbs.`
      : `${targetNumber}º Canteiro liberado (-${cost} moedas)! Pronto para plantar ervas e flores.`,
  };
}

export function harvestGardenBed(
  bed: GardenBedStatus,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  ingredientId: PlantIngredientId | null;
  message: string;
} {
  const en = lang === 'en';
  if (!isGardenBedUnlocked(bed)) {
    return {
      ok: false,
      ingredientId: null,
      message: en ? 'Unlock this garden bed before harvesting.' : 'Desbloqueie este canteiro antes de colher.',
    };
  }
  if (bed.stage !== 'ready' || !bed.ingredientId) {
    return {
      ok: false,
      ingredientId: null,
      message: en
        ? 'This garden bed is not ripe for harvest yet.'
        : 'Este canteiro ainda não está maduro para colheita.',
    };
  }
  const harvestedId = bed.ingredientId;
  bed.stage = 'empty';
  bed.ingredientId = null;
  bed.watered = false;
  bed.nightsRemaining = 0;

  const ingName = getIngredientName(harvestedId, lang, INGREDIENT_NAMES[harvestedId]);
  return {
    ok: true,
    ingredientId: harvestedId,
    message: en
      ? `Harvested +2x ${ingName}! Find seedlings in the forest to replant and water to grow in 2 days.`
      : `Colheu +2x ${ingName}! Busque mudas na floresta para replantar e regue para crescer em 2 dias.`,
  };
}

export function plantSeedInBed(
  bed: GardenBedStatus,
  seedId: PlantIngredientId,
  lang: GameLanguage = 'pt-BR'
): { ok: boolean; message: string } {
  const en = lang === 'en';
  if (!isGardenBedUnlocked(bed)) {
    return {
      ok: false,
      message: en
        ? 'This garden bed is still locked. Buy the upgrade first.'
        : 'Este canteiro ainda está bloqueado. Compre a expansão primeiro.',
    };
  }
  if (bed.stage !== 'empty') {
    return {
      ok: false,
      message: en
        ? 'The garden bed must be empty before planting a new seedling.'
        : 'O canteiro precisa estar vazio para plantar uma nova muda.',
    };
  }
  bed.stage = 'planted_dry';
  bed.ingredientId = seedId;
  bed.watered = false;
  bed.nightsRemaining = GARDEN_DRY_GROWTH_DAYS;
  const ingName = getIngredientName(seedId, lang, INGREDIENT_NAMES[seedId]);
  return {
    ok: true,
    message: en
      ? `Planted ${ingName} seedling! Takes ${GARDEN_DRY_GROWTH_DAYS} days unwatered — use the Watering Can to cut it to ${GARDEN_WATERED_GROWTH_DAYS} days.`
      : `Muda de ${ingName} plantada! Leva ${GARDEN_DRY_GROWTH_DAYS} dias sem regar — regue com o Regador para reduzir para ${GARDEN_WATERED_GROWTH_DAYS} dias.`,
  };
}

export function waterGardenBed(
  bed: GardenBedStatus,
  hasWateringCan: boolean,
  lang: GameLanguage = 'pt-BR',
  wateringCanWater: number = MAX_WATERING_CAN_WATER
): { ok: boolean; message: string } {
  const en = lang === 'en';
  if (!isGardenBedUnlocked(bed)) {
    return {
      ok: false,
      message: en ? 'Unlock this garden bed first.' : 'Desbloqueie este canteiro primeiro.',
    };
  }
  if (bed.stage !== 'planted_dry' || !bed.ingredientId) {
    return {
      ok: false,
      message:
        bed.stage === 'growing'
          ? en
            ? 'This bed is already watered and growing faster.'
            : 'Este canteiro já está regado e crescendo mais rápido.'
          : en
          ? 'Plant a forest seedling before watering.'
          : 'Plante uma muda da floresta antes de regar.',
    };
  }
  if (!hasWateringCan) {
    return {
      ok: false,
      message: en
        ? 'Pick up the Watering Can beside the cabin front door before watering!'
        : 'Pegue o Regador ao lado da porta de entrada da cabana antes de regar!',
    };
  }
  if (wateringCanWater <= 0) {
    return {
      ok: false,
      message: en
        ? 'Your Watering Can is empty! Draw water at the well beside the cabin and press [E] on the full bucket with the watering can in hand.'
        : 'Seu Regador está vazio! Puxe água no poço ao lado da cabana e pressione [E] no balde cheio segurando o regador.',
    };
  }
  bed.watered = true;
  bed.stage = 'growing';
  bed.nightsRemaining = Math.max(1, bed.nightsRemaining - 1);
  const ingName = getIngredientName(bed.ingredientId, lang, INGREDIENT_NAMES[bed.ingredientId]);
  return {
    ok: true,
    message: en
      ? `Bed watered! ${ingName} will bloom in ${bed.nightsRemaining} ${bed.nightsRemaining === 1 ? 'day' : 'days'} (2 days total).`
      : `Canteiro regado! ${ingName} crescerá em ${bed.nightsRemaining} ${bed.nightsRemaining === 1 ? 'dia' : 'dias'} (2 dias no total).`,
  };
}

export function advanceGardenBedNight(bed: GardenBedStatus): boolean {
  if (!isGardenBedUnlocked(bed)) return false;
  if ((bed.stage !== 'planted_dry' && bed.stage !== 'growing') || !bed.ingredientId) {
    return false;
  }
  bed.nightsRemaining = Math.max(0, bed.nightsRemaining - 1);
  if (bed.nightsRemaining <= 0) {
    bed.stage = 'ready';
    bed.watered = false;
    bed.nightsRemaining = 0;
    return true;
  }
  return false;
}

const DEFAULT_SIGNATURE_BED_PLANTS: Readonly<Record<string, PlantIngredientId>> = {
  'bed-orvalho': 'flor_orvalho',
  'bed-vidro': 'cogumelo_vidro',
  'bed-cinza': 'folha_cinza',
};

export function regenerateEmptySignatureGardenBeds(beds: GardenBedStatus[]): number {
  let regenerated = 0;
  for (const bed of beds) {
    if (!isGardenBedUnlocked(bed)) continue;
    const defaultPlant = DEFAULT_SIGNATURE_BED_PLANTS[bed.id];
    if (!defaultPlant) continue;
    if (bed.stage === 'empty') {
      bed.stage = 'ready';
      bed.ingredientId = defaultPlant;
      bed.watered = false;
      bed.nightsRemaining = 0;
      regenerated += 1;
    }
  }
  return regenerated;
}

export function interactWateringCanSpot(
  hasWateringCan: boolean,
  lang: GameLanguage = 'pt-BR'
): {
  hasWateringCan: boolean;
  action: 'picked_up' | 'returned';
  message: string;
} {
  const en = lang === 'en';
  if (hasWateringCan) {
    return {
      hasWateringCan: false,
      action: 'returned',
      message: en
        ? 'Watering Can returned to its stand on the cabin porch.'
        : 'Regador devolvido ao suporte na varanda da cabana.',
    };
  }
  return {
    hasWateringCan: true,
    action: 'picked_up',
    message: en
      ? 'Watering Can stowed in your bag! Watering beds cuts growth from 3 to 2 days.'
      : 'Regador guardado na bolsa! Regar os canteiros reduz o crescimento de 3 para 2 dias.',
  };
}

