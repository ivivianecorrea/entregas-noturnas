import {
  ALL_POTION_IDS,
  CAULDRON_RECIPE_BOOK,
  INGREDIENT_LIST,
  isComplexPotion,
  type CauldronRecipeBookEntry,
  type IngredientMeta,
} from './alchemy';
import {
  BESTIARY_PAGE_CANVAS_HEIGHT,
  BESTIARY_PAGE_CANVAS_WIDTH,
  BESTIARY_PIXEL_FONT_FAMILY,
} from './bestiary';
import {
  getIngredientName,
  getIngredientOrigin,
  getIngredientShortHint,
  getPotionName,
  getRecipeDisplay,
  type GameLanguage,
} from './i18n';
import {
  drawBlackSilhouetteSprite,
  drawPixelSprite,
  INGREDIENT_SPRITES,
  RECIPE_RESULT_SPRITES,
  type PixelSpriteSpec,
} from './ingredientSprites';
import type { IngredientId, PotionId, RecipeId } from './types';

export const RECIPE_BOOK_PAGE_CANVAS_WIDTH = BESTIARY_PAGE_CANVAS_WIDTH;
export const RECIPE_BOOK_PAGE_CANVAS_HEIGHT = BESTIARY_PAGE_CANVAS_HEIGHT;

// Paper canvas geometry ratios (1024x1408) used to guarantee DOM overlays stay inside the inner beige margin
export const RECIPE_BOOK_PAPER_INNER_BORDER_X_PCT = Number(
  ((44 / BESTIARY_PAGE_CANVAS_WIDTH) * 100).toFixed(2)
); // 4.30%
export const RECIPE_BOOK_PAPER_INNER_BORDER_Y_PCT = Number(
  ((44 / BESTIARY_PAGE_CANVAS_HEIGHT) * 100).toFixed(2)
); // 3.13%
export const RECIPE_BOOK_SPINE_SHADE_PCT = Number(
  ((68 / BESTIARY_PAGE_CANVAS_WIDTH) * 100).toFixed(2)
); // 6.64%

export interface RecipeBookPageSafeInsets {
  topPct: number;
  bottomPct: number;
  leftPct: number;
  rightPct: number;
}

/**
 * Returns safe inner percentage margins inside the projected 3D page box so all DOM text,
 * headers, boxes, and footers stay inside the light beige sheet and clear the double border,
 * spine shadow, and ~2% perspective trapezoid taper.
 */
export function getRecipeBookPageSafeInsets(
  side: 'left' | 'right'
): RecipeBookPageSafeInsets {
  return side === 'left'
    ? { topPct: 6.0, bottomPct: 6.0, leftPct: 7.0, rightPct: 8.4 }
    : { topPct: 6.0, bottomPct: 6.0, leftPct: 8.4, rightPct: 7.0 };
}

export type RecipeBookCategoryId = 'deliveries' | 'complex' | 'field' | 'ingredients';

export interface RecipeBookCategoryMeta {
  id: RecipeBookCategoryId;
  title: string;
  shortTitle: string;
  subtitle: string;
  accentHex: string;
}

export const RECIPE_BOOK_CATEGORIES: RecipeBookCategoryMeta[] = [
  {
    id: 'deliveries',
    title: 'Entregas Básicas',
    shortTitle: 'Entregas',
    subtitle: 'Poções de 2 ingredientes pedidas nas 3 vilas.',
    accentHex: '#255c39',
  },
  {
    id: 'complex',
    title: 'Poções Complexas',
    shortTitle: 'Complexas',
    subtitle: 'Receitas raras de 3 ingredientes (Noite 3+).',
    accentHex: '#945214',
  },
  {
    id: 'field',
    title: 'Óleos & Tônicos',
    shortTitle: 'Campo/Óleo',
    subtitle: 'Óleos de lampião, frascos sonoros e elixires.',
    accentHex: '#255378',
  },
  {
    id: 'ingredients',
    title: 'Ingredientes',
    shortTitle: 'Ingredientes',
    subtitle: 'Plantas, flores de bioma, resinas e raros.',
    accentHex: '#6a441e',
  },
];

const RECIPE_BOOK_CATEGORY_EN: Record<
  RecipeBookCategoryId,
  { title: string; shortTitle: string; subtitle: string }
> = {
  deliveries: {
    title: 'Basic Deliveries',
    shortTitle: 'Deliveries',
    subtitle: 'Simple 2-ingredient brews for valley orders.',
  },
  complex: {
    title: 'Complex Brews',
    shortTitle: 'Complex',
    subtitle: 'Rare 3-ingredient blends (Night 3+).',
  },
  field: {
    title: 'Oils & Tonics',
    shortTitle: 'Field/Oil',
    subtitle: 'Lantern oils, sound flasks, and field elixirs.',
  },
  ingredients: {
    title: 'Ingredients',
    shortTitle: 'Ingredients',
    subtitle: 'Wild plants, biome flowers, resins & rare wares.',
  },
};

export function getRecipeBookCategoryCopy(
  id: RecipeBookCategoryId,
  lang: GameLanguage,
  fallbackPt: { title: string; shortTitle: string; subtitle: string }
): { title: string; shortTitle: string; subtitle: string } {
  if (lang === 'en') return RECIPE_BOOK_CATEGORY_EN[id] ?? fallbackPt;
  return fallbackPt;
}

export interface RecipeBookRecipeEntry {
  kind: 'recipe';
  number: number;
  spread: number;
  category: 'deliveries' | 'complex' | 'field';
  id: RecipeId;
  recipe: CauldronRecipeBookEntry;
}

export interface RecipeBookIngredientEntry {
  kind: 'ingredient';
  number: number;
  spread: number;
  category: 'ingredients';
  id: IngredientId;
  ingredient: IngredientMeta;
}

export type RecipeBookEntryDef = RecipeBookRecipeEntry | RecipeBookIngredientEntry;

const DELIVERY_SET = new Set<string>(ALL_POTION_IDS);

function buildRecipeBookEntries(): RecipeBookEntryDef[] {
  const deliveries = CAULDRON_RECIPE_BOOK.filter(
    (r) => DELIVERY_SET.has(r.id) && !isComplexPotion(r.id as PotionId)
  );
  const complex = CAULDRON_RECIPE_BOOK.filter(
    (r) => DELIVERY_SET.has(r.id) && isComplexPotion(r.id as PotionId)
  );
  const field = CAULDRON_RECIPE_BOOK.filter((r) => !DELIVERY_SET.has(r.id));

  const out: RecipeBookEntryDef[] = [];
  let idx = 1;

  for (const r of deliveries) {
    out.push({ kind: 'recipe', number: idx, spread: idx, category: 'deliveries', id: r.id, recipe: r });
    idx += 1;
  }
  for (const r of complex) {
    out.push({ kind: 'recipe', number: idx, spread: idx, category: 'complex', id: r.id, recipe: r });
    idx += 1;
  }
  for (const r of field) {
    out.push({ kind: 'recipe', number: idx, spread: idx, category: 'field', id: r.id, recipe: r });
    idx += 1;
  }
  for (const ing of INGREDIENT_LIST) {
    out.push({
      kind: 'ingredient',
      number: idx,
      spread: idx,
      category: 'ingredients',
      id: ing.id,
      ingredient: ing,
    });
    idx += 1;
  }
  return out;
}

export const RECIPE_BOOK_ENTRIES: RecipeBookEntryDef[] = buildRecipeBookEntries();
export const RECIPE_BOOK_TOTAL_ENTRIES = RECIPE_BOOK_ENTRIES.length; // 32
export const RECIPE_BOOK_TOTAL_SPREADS = RECIPE_BOOK_ENTRIES.length + 1; // Spread 0 (Index) + 32 entries

export function clampRecipeBookSpread(spread: number): number {
  if (!Number.isFinite(spread)) return 0;
  return Math.max(0, Math.min(RECIPE_BOOK_TOTAL_SPREADS - 1, Math.floor(spread)));
}

export function getRecipeBookEntryForSpread(spread: number): RecipeBookEntryDef | null {
  const safe = clampRecipeBookSpread(spread);
  if (safe === 0) return null;
  return RECIPE_BOOK_ENTRIES[safe - 1] ?? null;
}

export interface RecipeBookCategoryIndexRow {
  category: RecipeBookCategoryMeta;
  startSpread: number;
  endSpread: number;
  discoveredCount: number;
  totalCount: number;
  uvYMin: number;
  uvYMax: number;
}

export function getRecipeBookCategoryIndexRows(
  discoveredIngredients: ReadonlySet<IngredientId> | ReadonlyArray<IngredientId>,
  discoveredRecipes: ReadonlySet<RecipeId> | ReadonlyArray<RecipeId>,
  lang: GameLanguage = 'pt-BR'
): RecipeBookCategoryIndexRow[] {
  const ingSet =
    discoveredIngredients instanceof Set ? discoveredIngredients : new Set(discoveredIngredients);
  const recSet = discoveredRecipes instanceof Set ? discoveredRecipes : new Set(discoveredRecipes);
  const topUv = 0.21;
  const bandHeight = 0.145;
  const bandGap = 0.02;

  return RECIPE_BOOK_CATEGORIES.map((cat, idx) => {
    const copy = getRecipeBookCategoryCopy(cat.id, lang, cat);
    const items = RECIPE_BOOK_ENTRIES.filter((e) => e.category === cat.id);
    const startSpread = items[0]?.spread ?? 1;
    const endSpread = items[items.length - 1]?.spread ?? startSpread;
    const discoveredCount = items.filter((e) =>
      e.kind === 'ingredient' ? ingSet.has(e.id) : recSet.has(e.id)
    ).length;
    const uvYMin = topUv + idx * (bandHeight + bandGap);
    return {
      category: { ...cat, ...copy },
      startSpread,
      endSpread,
      discoveredCount,
      totalCount: items.length,
      uvYMin,
      uvYMax: uvYMin + bandHeight,
    };
  });
}

export function resolveRecipeIndexCategoryClick(
  uvYFromTop: number,
  discoveredIngredients: ReadonlySet<IngredientId> | ReadonlyArray<IngredientId> = [],
  discoveredRecipes: ReadonlySet<RecipeId> | ReadonlyArray<RecipeId> = []
): number | null {
  const rows = getRecipeBookCategoryIndexRows(discoveredIngredients, discoveredRecipes);
  for (const row of rows) {
    if (uvYFromTop >= row.uvYMin && uvYFromTop <= row.uvYMax) {
      return row.startSpread;
    }
  }
  return null;
}

interface RecipeLorePack {
  lorePt: string;
  loreEn: string;
  effectPt: string;
  effectEn: string;
}

const RECIPE_LORE_MAP: Record<RecipeId, RecipeLorePack> = {
  elixir_orvalho: {
    lorePt: 'Infusão luminosa e suave preparada com flores úmidas da madrugada e fungos translúcidos.',
    loreEn: 'A gentle glowing brew steeped from dawn-kissed blossoms and translucent forest caps.',
    effectPt: 'Poção de entrega básica (2 ingredientes). Muito procurada na Clarabóia dos Cogumelos.',
    effectEn: 'Basic 2-ingredient delivery brew. Commonly ordered in Mushroom Skylight.',
  },
  tonico_nevoa: {
    lorePt: 'Líquido violeta que aquieta a mente e limpa a visão diante da neblina espessa dos canais.',
    loreEn: 'A violet draught that steadies the mind and clears the gaze along misty canals.',
    effectPt: 'Poção de entrega básica (2 ingredientes). Encomendada na Ponte do Espelho d\'Água.',
    effectEn: 'Basic 2-ingredient delivery brew. Frequently requested in Mirrorwater Bridge.',
  },
  essencia_cinzas: {
    lorePt: 'Extrato verde-fumê de aroma amadeirado, fervido devagar para aquecer casas sob raízes antigas.',
    loreEn: 'A smoky jade extract with a woody scent, simmered slowly to warm deep root cottages.',
    effectPt: 'Poção de entrega básica (2 ingredientes). Favorita na Raiz Oca do Salgueiro.',
    effectEn: 'Basic 2-ingredient delivery brew. Favored in Willow\'s Hollow Root.',
  },
  nectar_campestre: {
    lorePt: 'Mistura dourada e espessa com perfume de prado aberto, bagas silvestres e resina fresca.',
    loreEn: 'A thick golden nectar carrying scents of open meadows, wild berries, and fresh moss resin.',
    effectPt: 'Receita complexa de entrega (3 ingredientes · Noite 3+). Rende encomendas mais valiosas.',
    effectEn: 'Complex 3-ingredient delivery recipe (Night 3+). Commands higher courier pay.',
  },
  infusao_silvestre: {
    lorePt: 'Decocção rubi de orquídeas da mata profunda equilibrada com fruta fresca e pluma de coruja.',
    loreEn: 'A crimson decoction of deep woodland orchids balanced with tree fruit and an owl feather.',
    effectPt: 'Receita complexa de entrega (3 ingredientes · Noite 3+). Altamente valorizada nas vilas.',
    effectEn: 'Complex 3-ingredient delivery recipe (Night 3+). Highly prized across valley towns.',
  },
  filtro_lacustre: {
    lorePt: 'Elixir turquesa destilado com pétalas aquáticas que brilha como reflexo de lua sobre o lago.',
    loreEn: 'A turquoise elixir distilled with water lotus that shimmers like moonlight on calm lakes.',
    effectPt: 'Receita complexa de entrega (3 ingredientes · Noite 3+). Encomenda especial noturna.',
    effectEn: 'Complex 3-ingredient delivery recipe (Night 3+). Special late-night town order.',
  },
  elixir_crepusculo: {
    lorePt: 'Tônico crepuscular cintilante onde óleo vivo envolve pétalas noturnas e fruta da floresta.',
    loreEn: 'A twilight tonic where luminous oil suspends midnight petals and orchard fruit.',
    effectPt: 'Receita complexa de entrega (3 ingredientes · Noite 3+). Recompensa elevada na entrega.',
    effectEn: 'Complex 3-ingredient delivery recipe (Night 3+). High payout upon safe delivery.',
  },
  oleo_solar: {
    lorePt: 'Combustível âmbar refinado unindo óleo bruto da floresta com resina espessa de musgo.',
    loreEn: 'Refined amber fuel blending raw forest oil with thick moss resin for steady flame.',
    effectPt: 'Recarrega o lampião e rende +1 Frasco de Óleo [R] na bolsa.',
    effectEn: 'Refills your lantern and grants +1 Oil Flask [R] in your pouch.',
  },
  oleo_brasa: {
    lorePt: 'Óleo volátil de chama azul-alaranjada capaz de arder mesmo sob chuvas frias da floresta.',
    loreEn: 'A fiery blue-ember oil engineered to burn bright even through chilly valley rain.',
    effectPt: 'Recarrega o lampião com folga e adiciona +1 Frasco de Óleo [R].',
    effectEn: 'Boosts lantern oil reserves and yields +1 Oil Flask [R].',
  },
  oleo_cristalino: {
    lorePt: 'Essência doce e brilhante cristalizada a partir de esporos vítreos e óleo morno.',
    loreEn: 'A sweet glowing essence crystallized from glass mushrooms and warm luminous oil.',
    effectPt: 'Produz +1 Doce de Fada [T] para distrair Fadas-Gralha na escuridão.',
    effectEn: 'Yields +1 Fairy Sweet [T] to distract Magpie Fairies in the dark.',
  },
  oleo_cinzas: {
    lorePt: 'Óleo leve que desliza quase sem fumaça, misturando folhas prateadas para dar vigor ao passo.',
    loreEn: 'A swift smokeless oil steeped with ashleaf that sharpens your stride along dark paths.',
    effectPt: 'Rende +1 Tônico Veloz [K] e restaura +15% de óleo do lampião.',
    effectEn: 'Grants +1 Swift Tonic [K] and restores +15% lantern oil.',
  },
  cura_campestre: {
    lorePt: 'Clássico frasco escarlate da botica: fecha arranhões e acalma o fôlego após encontros na mata.',
    loreEn: 'A classic scarlet apothecary draught that mends bruises and restores weary breath.',
    effectPt: 'Adiciona +1 Frasco de Cura na mochila e recupera +25 de Vitalidade.',
    effectEn: 'Adds +1 Healing Flask to your bag and restores +25 Health immediately.',
  },
  frasco_suspiro: {
    lorePt: 'Ampola selada sob pressão acústica de fungos ocos; libera um estalo agudo ao destampar.',
    loreEn: 'An ampoule sealed with acoustic mushroom pressure; releases a piercing burst when uncorked.',
    effectPt: 'Cria +1 Frasco de Suspiro [G] para afastar criaturas próximas à força.',
    effectEn: 'Brews +1 Sigh Sound Flask [G] to drive nearby night creatures back.',
  },
  tonico_agilidade: {
    lorePt: 'Bebida esverdeada e mentolada que afasta o cansaço muscular em corridas e fugas noturnas.',
    loreEn: 'A brisk mint-green draught that clears fatigue during long sprints and night escapes.',
    effectPt: 'Fornece +1 Tônico Veloz [K] (+40% velocidade por 20s).',
    effectEn: 'Grants +1 Swift Tonic [K] (+40% sprint speed for 20s).',
  },
  elixir_termico: {
    lorePt: 'Mistura de 3 ingredientes que irradia calor interno contínuo contra tempestades geladas.',
    loreEn: 'A 3-ingredient warming blend that radiates steady internal heat through icy storms.',
    effectPt: 'Cria +1 Elixir Térmico [J] que concede imunidade temporária ao frio.',
    effectEn: 'Brews +1 Thermal Elixir [J] granting temporary immunity to cold exposure.',
  },
  tonico_floral: {
    lorePt: 'Infusão campestre dupla que revigora o corpo cansado enquanto acelera os reflexos.',
    loreEn: 'A double meadow infusion that mends worn stamina while quickening every step.',
    effectPt: 'Rende +1 Frasco de Cura e +1 Tônico Veloz [K] de uma só mistura.',
    effectEn: 'Yields +1 Healing Flask and +1 Swift Tonic [K] from a single brew.',
  },
  unguento_lacustre: {
    lorePt: 'Bálsamo quente preparado com lótus aquática para combater umidade após travessias.',
    loreEn: 'A warming balm brewed with water lotus to drive off chill after damp crossings.',
    effectPt: 'Adiciona +1 Elixir Térmico [J] e restaura +20 de Vitalidade na hora.',
    effectEn: 'Adds +1 Thermal Elixir [J] and restores +20 Health right away.',
  },
  oleo_plumagem: {
    lorePt: 'Combustível finíssimo filtrado em penas noturnas de coruja, queimando com pureza exemplar.',
    loreEn: 'Ultra-refined lantern fuel strained through owl feathers for remarkably clean combustion.',
    effectPt: 'Rende +2 Frascos de Óleo [R] e recarrega o lampião completamente.',
    effectEn: 'Produces +2 Oil Flasks [R] and tops up your lantern reserve.',
  },
  soro_asa_noturna: {
    lorePt: 'Elixir violeta-profundo preparado com membrana de morcego noturno, orquídea da mata e flor-de-orvalho.',
    loreEn: 'A deep-violet serum brewed with bat wing membrane, forest orchid, and cool dewflower.',
    effectPt: 'Receita complexa de entrega (3 ingredientes · Dia 4+). Rende entregas de alto valor.',
    effectEn: 'Complex 3-ingredient delivery brew (Day 4+). High-value late-night order.',
  },
  orvalho_lunar: {
    lorePt: 'Destilado prateado de lótus aquática, resina verde e asa de morcego que brilha sob a lua.',
    loreEn: 'A silver-cyan distillate blending water lotus, moss resin, and bat wing beneath moonlight.',
    effectPt: 'Receita complexa de entrega (3 ingredientes · Dia 4+). Muito procurada junto aos canais.',
    effectEn: 'Complex 3-ingredient delivery brew (Day 4+). Sought after along canal towns.',
  },
  elixir_asa_dourada: {
    lorePt: 'Preparo âmbar que une margarida do campo, pena de coruja e óleo luminoso em suspensão estável.',
    loreEn: 'An amber draught uniting sunny meadow daisy, owl feather, and glowing oil in balance.',
    effectPt: 'Receita complexa de entrega (3 ingredientes · Dia 4+). Encomenda especial das vilas.',
    effectEn: 'Complex 3-ingredient delivery brew (Day 4+). Special high-tier town order.',
  },
  elixir_eco_noturno: {
    lorePt: 'Frasco acústico misturando asa de morcego e flor do campo para agitar os sentidos na mata.',
    loreEn: 'An acoustic tonic blending bat wing with meadow daisy to sharpen night reflexes.',
    effectPt: 'Rende +1 Frasco de Som [G], +1 Tônico Veloz [K] e +15 de Vitalidade.',
    effectEn: 'Grants +1 Sound Flask [G], +1 Swift Tonic [K] & +15 HP.',
  },
  oleo_morcego: {
    lorePt: 'Óleo sombrio de longa queima filtrado com asa de morcego para atravessar madrugadas fechadas.',
    loreEn: 'Slow-burning dark lantern oil infused with bat wing for enduring late-night treks.',
    effectPt: 'Rende +2 Frascos de Óleo [R] e restaura +40% de óleo no lampião.',
    effectEn: 'Yields +2 Oil Flasks [R] and restores +40% lantern oil.',
  },
};

const INGREDIENT_LORE_MAP: Record<IngredientId, { lorePt: string; loreEn: string }> = {
  flor_orvalho: {
    lorePt: 'Pétalas azuis que acumulam gotículas frias mesmo em noites secas. Cultive também nos canteiros.',
    loreEn: 'Blue petals that gather crisp droplets even on dry nights. Also grows in garden beds.',
  },
  cogumelo_vidro: {
    lorePt: 'Fungo violáceo semitranslúcido que brilha suavemente sob a copa fechada dos pinheiros.',
    loreEn: 'A translucent violet mushroom casting a faint glow beneath dense pine canopies.',
  },
  folha_cinza: {
    lorePt: 'Folha prateada de aroma seco e mineral, colhida na mata sul ou replantada no quintal.',
    loreEn: 'Silvery mineral-scented foliage found in the southern woods or regrown in cabin soil.',
  },
  flor_campo: {
    lorePt: 'Margarida dourada de pétalas firmes que desabrocha nos prados abertos e também pode ser cultivada nos canteiros.',
    loreEn: 'A sturdy golden meadow daisy blooming across sunny clearings and plantable in garden beds.',
  },
  flor_floresta: {
    lorePt: 'Orquídea rara de matiz magenta escondida em clareiras sombreadas; replante nos canteiros após colher.',
    loreEn: 'A rare magenta orchid hidden inside shaded glades; can also be replanted in garden beds.',
  },
  flor_agua: {
    lorePt: 'Lótus rósea flutuando sobre águas calmas do lago que também floresce nos canteiros da cabana.',
    loreEn: 'A rose-tipped lotus floating on calm lakes that can also be cultivated in cabin garden beds.',
  },
  fruta_silvestre: {
    lorePt: 'Fruta vermelha e suculenta que cai ao sacudir árvores frutíferas [E]; também recupera vida.',
    loreEn: 'Juicy crimson fruit dropped by shaking orchard trees [E]; can also be eaten for vigor.',
  },
  frutinha_arbusto: {
    lorePt: 'Bagas roxas brilhantes colhidas direto de arbustos silvestres ao longo das trilhas.',
    loreEn: 'Bright violet berries gathered from glowing woodland shrubs along winding paths.',
  },
  oleo_luminoso: {
    lorePt: 'Gota dourada inflamável obtida com cautela ao interagir agachado [Ctrl] com Raposas ou Besouros.',
    loreEn: 'Flammable golden essence gathered quietly while crouched [Ctrl] near Foxes or Beetles.',
  },
  resina: {
    lorePt: 'Seiva verde pegajosa coletada de Sapos-da-Floresta perto de lagoas e brejos úmidos.',
    loreEn: 'Sticky emerald resin gently collected from Forest Frogs beside damp ponds and banks.',
  },
  pena_coruja: {
    lorePt: 'Pluma macia e silenciosa deixada por Corujas-do-Bosque quando abordadas sem sustos.',
    loreEn: 'A whisper-soft plume gathered from Woodland Owls when approached with quiet steps.',
  },
  asa_morcego: {
    lorePt: 'Membrana leve recolhida de Morcegos noturnos ao aproximar-se sem correr [Ctrl] nas clareiras da mata.',
    loreEn: 'Light wing membrane gathered from nocturnal Bats by sneaking quietly [Ctrl] through forest glades.',
  },
  esporo_dourado: {
    lorePt: 'Pó mineral raro vendido exclusivamente no Ateliê dos Lampiões da Clarabóia dos Cogumelos.',
    loreEn: 'Rare luminous dust sold exclusively at the Lantern Atelier in Mushroom Skylight.',
  },
  lagrima_espelho: {
    lorePt: 'Gota cristalina preservada em ampola na Loja de Frascos e Rolhas da Ponte do Espelho d\'Água.',
    loreEn: 'A crystalline droplet sold in ampoules at the Flask & Cork Shop in Mirrorwater Bridge.',
  },
  seiva_salgueiro: {
    lorePt: 'Seiva âmbar anciã vendida apenas na Botica de Viagem sob a Raiz Oca do Salgueiro.',
    loreEn: 'Ancient amber sap stocked only at the Travel Apothecary in Willow\'s Hollow Root.',
  },
};

export interface RecipeBookResolvedCopy {
  isDiscovered: boolean;
  categoryTitle: string;
  categoryShort: string;
  title: string;
  subtitle: string;
  formulaParts: Array<{ id: IngredientId; label: string; discovered: boolean }>;
  loreText: string;
  highlightTitle: string;
  highlightText: string;
}

export function getRecipeBookEntryCopy(
  entry: RecipeBookEntryDef,
  discoveredIngredients: ReadonlySet<IngredientId> | ReadonlyArray<IngredientId>,
  discoveredRecipes: ReadonlySet<RecipeId> | ReadonlyArray<RecipeId>,
  lang: GameLanguage = 'pt-BR'
): RecipeBookResolvedCopy {
  const en = lang === 'en';
  const ingSet =
    discoveredIngredients instanceof Set ? discoveredIngredients : new Set(discoveredIngredients);
  const recSet = discoveredRecipes instanceof Set ? discoveredRecipes : new Set(discoveredRecipes);
  const rawCat =
    RECIPE_BOOK_CATEGORIES.find((c) => c.id === entry.category) ?? RECIPE_BOOK_CATEGORIES[0];
  const catCopy = getRecipeBookCategoryCopy(rawCat.id, lang, rawCat);

  if (entry.kind === 'ingredient') {
    const ing = entry.ingredient;
    const isDiscovered = ingSet.has(ing.id);
    const origin = getIngredientOrigin(ing.id, lang, ing.shortHint);
    const lorePack = INGREDIENT_LORE_MAP[ing.id];
    return {
      isDiscovered,
      categoryTitle: catCopy.title,
      categoryShort: catCopy.shortTitle,
      title: isDiscovered ? getIngredientName(ing.id, lang, ing.name) : '???',
      subtitle: isDiscovered
        ? getIngredientShortHint(ing.id, lang, ing.shortHint)
        : en
        ? 'Undiscovered Ingredient'
        : 'Ingrediente Desconhecido',
      formulaParts: [],
      loreText: isDiscovered
        ? en
          ? lorePack.loreEn
          : lorePack.lorePt
        : en
        ? 'Gather this specimen in the wild, harvest it from cabin garden beds, or acquire it in town shops to register it here.'
        : 'Colete este material na floresta, colha nos canteiros ou adquira nas lojas das vilas para catalogá-lo aqui.',
      highlightTitle: en ? 'WHERE TO FIND' : 'ONDE ENCONTRAR',
      highlightText: isDiscovered
        ? origin
        : en
        ? `Clue: ${origin}`
        : `Dica: ${origin}`,
    };
  }

  const r = entry.recipe;
  const isDiscovered = recSet.has(r.id);
  const isDelivery = DELIVERY_SET.has(r.id);
  const isComplex = isDelivery && isComplexPotion(r.id as PotionId);
  const localized = getRecipeDisplay(r.id, lang, { name: r.name, posterLabel: r.posterLabel });
  const title = isDiscovered
    ? isDelivery
      ? getPotionName(r.id as PotionId, lang)
      : localized.name
    : '???';

  const reqIngs: IngredientId[] = r.ingC ? [r.ingA, r.ingB, r.ingC] : [r.ingA, r.ingB];
  const formulaParts = reqIngs.map((ingId) => {
    const known = ingSet.has(ingId);
    return {
      id: ingId,
      label: known ? getIngredientName(ingId, lang) : '???',
      discovered: known,
    };
  });

  const lorePack = RECIPE_LORE_MAP[r.id];
  const ingCount = reqIngs.length;

  return {
    isDiscovered,
    categoryTitle: catCopy.title,
    categoryShort: catCopy.shortTitle,
    title,
    subtitle: isDiscovered
      ? isComplex
        ? en
          ? 'Complex Brew · 3 Ingredients'
          : 'Mistura Complexa · 3 Ingredientes'
        : isDelivery
        ? en
          ? 'Delivery Potion · 2 Ingredients'
          : 'Poção de Entrega · 2 Ingredientes'
        : en
        ? `Field / Oil Formula · ${ingCount} Ingredients`
        : `Fórmula de Campo/Óleo · ${ingCount} Ingredientes`
      : en
      ? `Undiscovered Recipe (${ingCount} Ingredients)`
      : `Receita Não Descoberta (${ingCount} Ingredientes)`,
    formulaParts,
    loreText: isDiscovered
      ? en
        ? lorePack.loreEn
        : lorePack.lorePt
      : en
      ? 'Drop the right combination of ingredients into the Cabin Cauldron and bottle the mixture to record this formula.'
      : 'Misture a combinação certa de ingredientes no Caldeirão da cabana e engarrafe o resultado para registrar esta receita.',
    highlightTitle: isDiscovered
      ? en
        ? 'EFFECT & USE'
        : 'EFEITO & USO'
      : en
      ? 'CAULDRON HINT'
      : 'DICA DE PREPARO',
    highlightText: isDiscovered
      ? en
        ? lorePack.effectEn
        : lorePack.effectPt
      : en
      ? `Mix ${ingCount} matching ingredients in the Cauldron${isComplex ? ' (Night 3+)' : ''}.`
      : `Misture ${ingCount} ingredientes compatíveis no Caldeirão${isComplex ? ' (Noite 3+)' : ''}.`,
  };
}

export interface RecipeBookRightPageModel {
  isDiscovered: boolean;
  categoryShort: string;
  title: string;
  subtitle: string | null;
  showTextFormulaBox: false;
  loreText: string;
  highlightTitle: string;
  highlightText: string;
}

export function getRecipeBookRightPageModel(
  entry: RecipeBookEntryDef,
  discoveredIngredients: ReadonlySet<IngredientId> | ReadonlyArray<IngredientId>,
  discoveredRecipes: ReadonlySet<RecipeId> | ReadonlyArray<RecipeId>,
  lang: GameLanguage = 'pt-BR'
): RecipeBookRightPageModel {
  const copy = getRecipeBookEntryCopy(entry, discoveredIngredients, discoveredRecipes, lang);
  return {
    isDiscovered: copy.isDiscovered,
    categoryShort: copy.categoryShort,
    title: copy.title,
    subtitle: entry.kind === 'recipe' ? null : copy.subtitle,
    showTextFormulaBox: false,
    loreText: copy.loreText,
    highlightTitle: copy.highlightTitle,
    highlightText: copy.highlightText,
  };
}

export interface RecipeBookLeftCardLabel {
  kind: 'ingredient' | 'recipe';
  parts: Array<{ id: string; label: string; discovered: boolean }>;
  text: string;
}

export function getRecipeBookLeftCardLabel(
  entry: RecipeBookEntryDef,
  discoveredIngredients: ReadonlySet<IngredientId> | ReadonlyArray<IngredientId>,
  discoveredRecipes: ReadonlySet<RecipeId> | ReadonlyArray<RecipeId>,
  lang: GameLanguage = 'pt-BR'
): RecipeBookLeftCardLabel {
  const copy = getRecipeBookEntryCopy(entry, discoveredIngredients, discoveredRecipes, lang);
  if (entry.kind === 'ingredient') {
    return {
      kind: 'ingredient',
      parts: [{ id: entry.id, label: copy.title, discovered: copy.isDiscovered }],
      text: copy.title,
    };
  }
  return {
    kind: 'recipe',
    parts: copy.formulaParts.map((part) => ({
      id: part.id,
      label: part.label,
      discovered: part.discovered,
    })),
    text: copy.formulaParts.map((part) => part.label).join(' + '),
  };
}

function applyCrispLetterSpacing(ctx: CanvasRenderingContext2D, px: string) {
  const anyCtx = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in anyCtx) {
    anyCtx.letterSpacing = px;
  }
}

function drawCoverBotanicalEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  // Pixel-styled brass cauldron + glowing emerald potion & leaf emblem
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(cx + x), Math.round(cy + y), Math.round(w), Math.round(h));
  };

  // Subtle glow aura inside cauldron opening
  px(-70, -78, 140, 26, '#48a868');
  px(-44, -98, 88, 22, '#7ce89d');
  px(-16, -124, 32, 22, '#d2ffd6');

  // Rising steam bubbles
  px(-42, -138, 18, 18, '#a6f2b8');
  px(24, -148, 22, 22, '#c8ffd4');

  // Cauldron rim
  px(-108, -56, 216, 26, '#e8c270');
  px(-96, -50, 192, 14, '#8c6525');

  // Cauldron belly
  px(-122, -30, 244, 108, '#101812');
  px(-112, -24, 224, 96, '#233627');
  px(-96, -14, 192, 76, '#18261b');
  // Brass cauldron belt
  px(-118, 12, 236, 18, '#c8a052');
  px(-118, 18, 236, 6, '#7a5920');

  // Cauldron feet
  px(-86, 78, 34, 28, '#101812');
  px(52, 78, 34, 28, '#101812');
  px(-78, 80, 20, 20, '#c8a052');
  px(58, 80, 20, 20, '#c8a052');

  // Flanking botanical leaves in gold/sage
  px(-178, -12, 42, 18, '#95c97a');
  px(-198, -28, 34, 18, '#c8a052');
  px(136, -12, 42, 18, '#95c97a');
  px(164, -28, 34, 18, '#c8a052');
}

export function drawRecipeBookCoverCanvas(
  canvas: HTMLCanvasElement,
  lang: GameLanguage = 'pt-BR'
) {
  const en = lang === 'en';
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  applyCrispLetterSpacing(ctx, '1.5px');

  // Moss/botanical green leather cover
  ctx.fillStyle = '#1f3a24';
  ctx.fillRect(0, 0, w, h);

  // Subtle stitched dark green border & aged brass inner frame
  ctx.strokeStyle = '#102114';
  ctx.lineWidth = 28;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.strokeStyle = '#c8a052';
  ctx.lineWidth = 10;
  ctx.strokeRect(58, 58, w - 116, h - 116);

  // Brass corner plates with rivets
  ctx.fillStyle = '#c8a052';
  [
    [34, 34],
    [w - 100, 34],
    [34, h - 100],
    [w - 100, h - 100],
  ].forEach(([rx, ry]) => {
    ctx.fillRect(rx, ry, 66, 66);
    ctx.fillStyle = '#5c4119';
    ctx.fillRect(rx + 20, ry + 20, 26, 26);
    ctx.fillStyle = '#c8a052';
  });

  // Central stitched dark emerald plaque
  ctx.fillStyle = '#132617';
  ctx.fillRect(212, 280, 600, 400);
  ctx.strokeStyle = '#c8a052';
  ctx.lineWidth = 8;
  ctx.strokeRect(212, 280, 600, 400);

  drawCoverBotanicalEmblem(ctx, w / 2, 488);

  // Title typography in Google Font Silkscreen
  ctx.fillStyle = '#fff5d9';
  ctx.textAlign = 'center';
  ctx.font = `700 84px ${BESTIARY_PIXEL_FONT_FAMILY}`;
  ctx.fillText(en ? 'RECIPES' : 'RECEITAS', w / 2, 830);
  ctx.font = `400 40px ${BESTIARY_PIXEL_FONT_FAMILY}`;
  ctx.fillStyle = '#c8e3b0';
  ctx.fillText(en ? 'ALCHEMY GRIMOIRE' : 'GRIMÓRIO ALQUÍMICO', w / 2, 922);

  ctx.font = `700 36px ${BESTIARY_PIXEL_FONT_FAMILY}`;
  ctx.fillStyle = '#fff2d6';
  ctx.fillText(en ? '[Q] or [Click] Open' : '[Q] ou [Clique] Abrir', w / 2, 1110);
}

export interface DrawRecipeBookSpreadOptions {
  drawText?: boolean;
  lang?: GameLanguage;
}

function drawPixelSpecInBox(
  ctx: CanvasRenderingContext2D,
  spec: PixelSpriteSpec,
  centerX: number,
  centerY: number,
  pixelScale: number,
  discovered: boolean,
  silhouetteHex = '#15110d'
) {
  const dx = Math.round(centerX - (16 * pixelScale) / 2);
  const dy = Math.round(centerY - (16 * pixelScale) / 2);
  if (discovered) {
    drawPixelSprite(ctx, spec, dx, dy, pixelScale);
  } else {
    drawBlackSilhouetteSprite(ctx, spec, dx, dy, pixelScale, silhouetteHex);
  }
}

export function drawRecipeBookSpreadPages(
  leftCanvas: HTMLCanvasElement,
  rightCanvas: HTMLCanvasElement,
  spread: number,
  discoveredIngredients: ReadonlySet<IngredientId> | ReadonlyArray<IngredientId>,
  discoveredRecipes: ReadonlySet<RecipeId> | ReadonlyArray<RecipeId>,
  options: DrawRecipeBookSpreadOptions = {}
) {
  const drawText = options.drawText ?? false;
  const w = leftCanvas.width;
  const h = leftCanvas.height;
  const sx = w / RECIPE_BOOK_PAGE_CANVAS_WIDTH;
  const sy = h / RECIPE_BOOK_PAGE_CANVAS_HEIGHT;
  const s = Math.min(sx, sy);
  const px = (val: number) => Math.round(val * sx);
  const py = (val: number) => Math.round(val * sy);
  const ps = (val: number) => Math.max(12, Math.round(val * s));

  const lCtx = leftCanvas.getContext('2d')!;
  const rCtx = rightCanvas.getContext('2d')!;
  lCtx.imageSmoothingEnabled = false;
  rCtx.imageSmoothingEnabled = false;

  const PAPER_CREAM = '#f6edd7';
  const PAPER_BAND = '#e7d7b2';

  const paintPaperBase = (ctx: CanvasRenderingContext2D, isLeft: boolean) => {
    ctx.fillStyle = PAPER_CREAM;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = PAPER_BAND;
    ctx.fillRect(0, 0, w, py(26));
    ctx.fillRect(0, h - py(26), w, py(26));
    const spineShadeW = px(68);
    if (isLeft) {
      const grad = ctx.createLinearGradient(w - spineShadeW, 0, w, 0);
      grad.addColorStop(0, 'rgba(72,48,24,0)');
      grad.addColorStop(1, 'rgba(66,42,18,0.2)');
      ctx.fillStyle = grad;
      ctx.fillRect(w - spineShadeW, 0, spineShadeW, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, spineShadeW, 0);
      grad.addColorStop(0, 'rgba(66,42,18,0.2)');
      grad.addColorStop(1, 'rgba(72,48,24,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, spineShadeW, h);
    }

    // Double aged botanical ruled margin border
    ctx.strokeStyle = '#6c7c4e';
    ctx.lineWidth = Math.max(2, ps(5));
    ctx.strokeRect(px(32), py(32), w - px(64), h - py(64));
    ctx.strokeStyle = '#9c8357';
    ctx.lineWidth = Math.max(1, ps(2));
    ctx.strokeRect(px(44), py(44), w - px(88), h - py(88));
  };

  paintPaperBase(lCtx, true);
  paintPaperBase(rCtx, false);

  const safeSpread = clampRecipeBookSpread(spread);
  if (safeSpread === 0) {
    return;
  }

  const entry = getRecipeBookEntryForSpread(safeSpread);
  if (!entry) return;

  const ingSet =
    discoveredIngredients instanceof Set ? discoveredIngredients : new Set(discoveredIngredients);
  const recSet = discoveredRecipes instanceof Set ? discoveredRecipes : new Set(discoveredRecipes);

  const discovered =
    entry.kind === 'ingredient' ? ingSet.has(entry.id) : recSet.has(entry.id);

  // LEFT PAGE: Tilted framed alchemy plate with masking tape & pixel illustration
  lCtx.save();
  lCtx.translate(w * 0.5, h * 0.5);
  lCtx.rotate(-0.024);
  const cardW = px(700);
  const cardH = py(820);
  const cx0 = -cardW / 2;
  const cy0 = -cardH / 2;

  // Drop shadow on parchment
  lCtx.fillStyle = 'rgba(24, 22, 10, 0.30)';
  lCtx.fillRect(cx0 + px(16), cy0 + py(20), cardW, cardH);

  // Card backing
  lCtx.fillStyle = discovered ? '#faf5e8' : '#dcd0b4';
  lCtx.fillRect(cx0, cy0, cardW, cardH);
  lCtx.strokeStyle = discovered ? '#6e7b52' : '#736245';
  lCtx.lineWidth = Math.max(2, ps(7));
  lCtx.strokeRect(cx0, cy0, cardW, cardH);

  // Main specimen illustration well
  const photoX = cx0 + px(48);
  const photoY = cy0 + py(48);
  const photoW = cardW - px(96);
  const photoH = entry.kind === 'recipe' ? py(430) : py(560);

  lCtx.fillStyle = discovered ? '#ede0c2' : '#cab894';
  lCtx.fillRect(photoX, photoY, photoW, photoH);
  lCtx.strokeStyle = discovered ? '#4d5c38' : '#5e4b30';
  lCtx.lineWidth = Math.max(2, ps(6));
  lCtx.strokeRect(photoX, photoY, photoW, photoH);

  // Inner grid watermark inside specimen frame
  lCtx.strokeStyle = discovered ? 'rgba(92, 108, 66, 0.16)' : 'rgba(64, 52, 34, 0.14)';
  lCtx.lineWidth = Math.max(1, ps(2));
  lCtx.strokeRect(photoX + px(16), photoY + py(16), photoW - px(32), photoH - py(32));

  if (entry.kind === 'ingredient') {
    const spec = INGREDIENT_SPRITES[entry.id];
    const scale = Math.max(6, Math.round(18 * s));
    drawPixelSpecInBox(
      lCtx,
      spec,
      photoX + photoW / 2,
      photoY + photoH / 2,
      scale,
      discovered,
      '#1a140f'
    );
  } else {
    const r = entry.recipe;
    const resultSpec = RECIPE_RESULT_SPRITES[r.id];
    const mainScale = Math.max(5, Math.round(15 * s));
    drawPixelSpecInBox(
      lCtx,
      resultSpec,
      photoX + photoW / 2,
      photoY + photoH / 2,
      mainScale,
      discovered,
      '#18120d'
    );

    // Compact formula strip below the main potion frame (2 or 3 ingredients)
    const stripY = photoY + photoH + py(26);
    const stripH = py(148);
    lCtx.fillStyle = discovered ? '#e7d7b4' : '#c9b793';
    lCtx.fillRect(photoX, stripY, photoW, stripH);
    lCtx.strokeStyle = '#6b5333';
    lCtx.lineWidth = Math.max(2, ps(4));
    lCtx.strokeRect(photoX, stripY, photoW, stripH);

    const ings: IngredientId[] = r.ingC ? [r.ingA, r.ingB, r.ingC] : [r.ingA, r.ingB];
    const boxSize = px(108);
    const plusW = px(44);
    const totalStripW = ings.length * boxSize + (ings.length - 1) * plusW;
    let curX = photoX + (photoW - totalStripW) / 2;
    const ingScale = Math.max(3, Math.round(5.2 * s));

    ings.forEach((ingId, i) => {
      const boxY = stripY + (stripH - boxSize) / 2;
      const ingKnown = ingSet.has(ingId);
      lCtx.fillStyle = ingKnown ? '#faf2de' : '#d5c5a3';
      lCtx.fillRect(curX, boxY, boxSize, boxSize);
      lCtx.strokeStyle = '#5c462b';
      lCtx.lineWidth = Math.max(2, ps(3));
      lCtx.strokeRect(curX, boxY, boxSize, boxSize);
      drawPixelSpecInBox(
        lCtx,
        INGREDIENT_SPRITES[ingId],
        curX + boxSize / 2,
        boxY + boxSize / 2,
        ingScale,
        ingKnown,
        '#1a140f'
      );
      curX += boxSize;
      if (i < ings.length - 1) {
        // Draw crisp pixel '+' sign
        const pxMid = curX + plusW / 2;
        const pyMid = stripY + stripH / 2;
        lCtx.fillStyle = '#3b2412';
        lCtx.fillRect(pxMid - px(12), pyMid - py(4), px(24), py(8));
        lCtx.fillRect(pxMid - px(4), pyMid - py(12), px(8), py(24));
        curX += plusW;
      }
    });
  }

  // Masking tape strips holding the plate onto the page
  const drawTape = (tx: number, ty: number, angle: number) => {
    lCtx.save();
    lCtx.translate(tx, ty);
    lCtx.rotate(angle);
    lCtx.fillStyle = 'rgba(202, 198, 138, 0.9)';
    lCtx.fillRect(-px(74), -py(26), px(148), py(52));
    lCtx.strokeStyle = 'rgba(92, 98, 52, 0.65)';
    lCtx.lineWidth = Math.max(2, ps(4));
    lCtx.strokeRect(-px(74), -py(26), px(148), py(52));
    lCtx.restore();
  };
  drawTape(cx0 + px(74), cy0 + py(8), -0.56);
  drawTape(cx0 + cardW - px(74), cy0 + py(8), 0.56);

  // Small crimson wax seal stamp on bottom-right of card frame
  const sealX = cx0 + cardW - px(42);
  const sealY = cy0 + cardH - py(40);
  lCtx.fillStyle = discovered ? '#8f2822' : '#6c5a46';
  lCtx.fillRect(sealX - px(20), sealY - py(20), px(40), py(40));
  lCtx.fillStyle = discovered ? '#c94a3d' : '#85715a';
  lCtx.fillRect(sealX - px(12), sealY - py(12), px(24), py(24));

  lCtx.restore();

  if (!drawText) {
    return;
  }
}

export type TwoStepBookPhase = 'closed' | 'opening' | 'open' | 'closing';
export type TwoStepBookAction = 'equip' | 'open' | 'close_to_hand';

/**
 * Resolve o fluxo unificado em dois passos para livros na mão (Bestiário [Z] e Livro de Receitas [Q]):
 * - 1º toque (sem o livro na mão ou fechando): saca e segura o livro fechado na mão ('equip')
 * - 2º toque (já segurando o livro fechado na mão): abre o livro para leitura ('open')
 * - 3º toque (com o livro aberto ou abrindo): fecha a capa voltando a segurar na mão ('close_to_hand')
 */
export function resolveTwoStepBookToggle(
  holdingBook: boolean,
  phase: TwoStepBookPhase
): TwoStepBookAction {
  if (!holdingBook) {
    return 'equip';
  }
  if (phase === 'open' || phase === 'opening') {
    return 'close_to_hand';
  }
  return 'open';
}

