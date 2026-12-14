import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_POTION_IDS,
  getRecipePosterEntries,
  INGREDIENT_LIST,
  isComplexPotion,
  POTION_RECIPES,
} from '../game/alchemy';
import {
  getIngredientName,
  getIngredientShortHint,
  getPotionName,
} from '../game/i18n';
import {
  INGREDIENT_SPRITES,
  RECIPE_RESULT_SPRITES,
  type PixelSpriteSpec,
} from '../game/ingredientSprites';
import type { HudSnapshot, IngredientId, PotionId, RecipeId } from '../game/types';

type RecipeTab = 'all' | 'deliveries' | 'field' | 'ingredients';

interface PixelSpriteIconProps {
  spec: PixelSpriteSpec;
  discovered: boolean;
  sizeClass?: string;
  alt: string;
}

const PixelSpriteIcon: React.FC<PixelSpriteIconProps> = ({
  spec,
  discovered,
  sizeClass = 'h-8 w-8',
  alt,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 16, 16);
    spec.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || !ch) continue;
        const hex = spec.palette[ch];
        if (!hex) continue;
        ctx.fillStyle = discovered ? hex : '#1c1510';
        ctx.fillRect(x, y, 1, 1);
      }
    });
  }, [spec, discovered]);

  return (
    <canvas
      ref={canvasRef}
      width={16}
      height={16}
      aria-label={alt}
      className={`${sizeClass} shrink-0`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};

interface RecipeBookOverlayProps {
  hud: HudSnapshot;
  onClose: () => void;
}

const DELIVERY_POTION_SET = new Set<string>(ALL_POTION_IDS);

function getRecipeEffectHint(recipeId: RecipeId, en: boolean): string {
  switch (recipeId) {
    case 'elixir_orvalho':
    case 'tonico_nevoa':
    case 'essencia_cinzas':
      return en ? 'Basic 2-ingredient delivery potion' : 'Poção básica de entrega (2 ing.)';
    case 'nectar_campestre':
    case 'infusao_silvestre':
    case 'filtro_lacustre':
    case 'elixir_crepusculo':
      return en ? 'Complex 3-ingredient potion (Night 3+)' : 'Poção complexa (3 ing. · Noite 3+)';
    case 'oleo_solar':
    case 'oleo_brasa':
      return en ? 'Refills Oil Flasks (+1 flask)' : 'Recarrega Frascos de Óleo (+1 frasco)';
    case 'oleo_plumagem':
      return en ? 'Refills Oil Flasks (+2 flasks)' : 'Recarrega Frascos de Óleo (+2 frascos)';
    case 'oleo_cristalino':
      return en ? '1x Fairy Sweet [T]' : '1x Doce de Fada [T]';
    case 'oleo_cinzas':
      return en ? '1x Swift Tonic [K] + 15% oil' : '1x Tônico Veloz [K] + 15% óleo';
    case 'cura_campestre':
      return en ? '1x Healing Flask + 25 HP' : '1x Frasco de Cura + 25 Vida';
    case 'frasco_suspiro':
      return en ? '1x Sigh Sound Flask [G]' : '1x Frasco Sonoro [G]';
    case 'tonico_agilidade':
      return en ? '1x Swift Tonic [K]' : '1x Tônico Veloz [K]';
    case 'elixir_termico':
      return en ? '1x Thermal Elixir [J]' : '1x Elixir Térmico [J]';
    case 'tonico_floral':
      return en ? '1x Healing Flask + 1x Swift Tonic [K]' : '1x Frasco de Cura + 1x Tônico Veloz [K]';
    case 'unguento_lacustre':
      return en ? '1x Thermal Elixir [J] + 20 HP' : '1x Elixir Térmico [J] + 20 Vida';
    default:
      return '';
  }
}

export const RecipeBookOverlay: React.FC<RecipeBookOverlayProps> = ({ hud, onClose }) => {
  const [tab, setTab] = useState<RecipeTab>('all');
  const lang = hud.settings.language;
  const en = lang === 'en';

  const discoveredIngSet = useMemo(
    () => new Set<IngredientId>(hud.discoveredIngredients ?? []),
    [hud.discoveredIngredients]
  );
  const discoveredRecSet = useMemo(
    () => new Set<RecipeId>(hud.discoveredRecipes ?? []),
    [hud.discoveredRecipes]
  );

  const entries = useMemo(
    () => getRecipePosterEntries(discoveredIngSet, discoveredRecSet, lang),
    [discoveredIngSet, discoveredRecSet, lang]
  );

  const knownRecipesCount = entries.filter((e) => e.recipeDiscovered).length;
  const knownIngredientsCount = INGREDIENT_LIST.filter((ing) =>
    discoveredIngSet.has(ing.id)
  ).length;

  const filteredEntries = useMemo(() => {
    if (tab === 'deliveries') {
      return entries.filter((e) => DELIVERY_POTION_SET.has(e.id));
    }
    if (tab === 'field') {
      return entries.filter((e) => !DELIVERY_POTION_SET.has(e.id));
    }
    return entries;
  }, [entries, tab]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipe-book-title"
        className="font-pixel flex max-h-[92vh] w-full max-w-4xl flex-col border-4 border-[#57361d] bg-[#e9d7b1] text-[#241409] shadow-2xl"
      >
        {/* Cabeçalho do Livro de Receitas */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#7b5532]/65 bg-[#dec696] px-4 py-3 sm:px-6">
          <div>
            <h2
              id="recipe-book-title"
              className="font-map-title text-xl font-bold tracking-wide text-[#241409] sm:text-2xl"
            >
              {en ? 'Alchemy Recipe Book' : 'Livro de Receitas Alquímicas'}
            </h2>
            <p className="mt-0.5 text-xs font-bold text-[#4f3018] sm:text-sm">
              {en
                ? `Recipes: ${knownRecipesCount}/${entries.length} · Ingredients: ${knownIngredientsCount}/${INGREDIENT_LIST.length}`
                : `Receitas: ${knownRecipesCount}/${entries.length} · Ingredientes: ${knownIngredientsCount}/${INGREDIENT_LIST.length}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer border-2 border-[#57361d] bg-[#f7ebd1] px-3 py-1.5 text-xs font-bold text-[#241409] hover:bg-[#fff5e0] sm:text-sm"
          >
            {en ? '[Q / Esc] Close' : '[Q / Esc] Fechar'}
          </button>
        </div>

        {/* Abas de Navegação */}
        <div className="flex flex-wrap items-center gap-2 border-b-2 border-[#7b5532]/40 bg-[#e3cc9f] px-4 py-2.5 sm:px-6">
          {(
            [
              { id: 'all', pt: `Todas (${entries.length})`, en: `All (${entries.length})` },
              {
                id: 'deliveries',
                pt: `Entregas (${ALL_POTION_IDS.length})`,
                en: `Deliveries (${ALL_POTION_IDS.length})`,
              },
              {
                id: 'field',
                pt: `Óleos & Tônicos (${entries.length - ALL_POTION_IDS.length})`,
                en: `Oils & Tonics (${entries.length - ALL_POTION_IDS.length})`,
              },
              {
                id: 'ingredients',
                pt: `Ingredientes (${INGREDIENT_LIST.length})`,
                en: `Ingredients (${INGREDIENT_LIST.length})`,
              },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`cursor-pointer border-2 px-3 py-1 text-xs font-bold transition-colors sm:text-sm ${
                  active
                    ? 'border-[#3a200f] bg-[#57361d] text-[#fff6df]'
                    : 'border-[#7b5532]/60 bg-[#f4e5c3] text-[#2c190c] hover:bg-[#fbf0d7]'
                }`}
              >
                {en ? item.en : item.pt}
              </button>
            );
          })}
        </div>

        {/* Conteúdo Rolável Legível */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {tab === 'ingredients' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {INGREDIENT_LIST.map((ing) => {
                const known = discoveredIngSet.has(ing.id);
                const count = hud.ingredients[ing.id] ?? 0;
                const dispName = known
                  ? getIngredientName(ing.id, lang, ing.name)
                  : '???';
                const origin = known
                  ? getIngredientShortHint(ing.id, lang, ing.shortHint)
                  : en
                  ? 'Gather or receive in the world to reveal'
                  : 'Colete na floresta ou ganhe para revelar';
                return (
                  <div
                    key={ing.id}
                    className={`flex items-center gap-3 border-2 p-3 ${
                      known
                        ? 'border-[#6d4929]/75 bg-[#f7ebd0]'
                        : 'border-[#7b5532]/40 bg-[#dfd0ad]/80'
                    }`}
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#6d4929]/55 bg-[#e6d1a7]">
                      <PixelSpriteIcon
                        spec={INGREDIENT_SPRITES[ing.id]}
                        discovered={known}
                        sizeClass="h-9 w-9"
                        alt={dispName}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-base font-bold text-[#1f1208]">
                          {dispName}
                        </span>
                        <span className="shrink-0 border border-[#6d4929]/55 bg-[#e8d5ac] px-2 py-0.5 text-xs font-bold text-[#3b210f]">
                          {en ? `Bag: ${count}` : `Bolsa: ${count}`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-snug text-[#4d2f18]">{origin}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredEntries.map((row) => {
                const isDelivery = DELIVERY_POTION_SET.has(row.id);
                const isComplex = isDelivery && isComplexPotion(row.id as PotionId);
                const recTitle = row.recipeDiscovered
                  ? isDelivery
                    ? getPotionName(row.id as PotionId, lang)
                    : row.name
                  : '???';

                const ingALabel = row.ingADiscovered
                  ? getIngredientName(row.ingA, lang)
                  : '???';
                const ingBLabel = row.ingBDiscovered
                  ? getIngredientName(row.ingB, lang)
                  : '???';
                const ingCLabel = row.ingC
                  ? row.ingCDiscovered
                    ? getIngredientName(row.ingC, lang)
                    : '???'
                  : null;

                const formulaParts = [ingALabel, ingBLabel];
                if (ingCLabel) formulaParts.push(ingCLabel);

                const resultSprite = RECIPE_RESULT_SPRITES[row.id];
                const bagCount = isDelivery ? hud.craftedPotions[row.id as PotionId] ?? 0 : null;
                const reqLen = row.ingC
                  ? 3
                  : isDelivery
                  ? POTION_RECIPES[row.id as PotionId].length
                  : 2;

                return (
                  <div
                    key={row.id}
                    className={`flex flex-col justify-between gap-2.5 border-2 p-3.5 ${
                      row.recipeDiscovered
                        ? 'border-[#6d4929]/80 bg-[#f8edd5]'
                        : 'border-[#7b5532]/45 bg-[#dfd0ad]/85'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-base font-bold text-[#1f1208]">{recTitle}</div>
                        <div className="mt-0.5 text-xs font-bold text-[#5a3619]">
                          {row.recipeDiscovered
                            ? getRecipeEffectHint(row.id, en)
                            : en
                            ? `Undiscovered (${reqLen} ingredients)`
                            : `Não descoberta (${reqLen} ingredientes)`}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 border px-2 py-0.5 text-[11px] font-bold uppercase ${
                          isComplex
                            ? 'border-[#7c3f1d] bg-[#f2d0a4] text-[#4e2208]'
                            : isDelivery
                            ? 'border-[#3e6142] bg-[#d6ead4] text-[#1c3920]'
                            : 'border-[#4a5772] bg-[#d8e1f0] text-[#1c2840]'
                        }`}
                      >
                        {isComplex
                          ? en
                            ? 'Complex · 3x'
                            : 'Complexa · 3x'
                          : isDelivery
                          ? en
                            ? 'Delivery'
                            : 'Entrega'
                          : en
                          ? 'Field/Oil'
                          : 'Campo/Óleo'}
                      </span>
                    </div>

                    {/* Fórmula visual pixel-art + seta */}
                    <div className="flex flex-wrap items-center gap-1.5 border border-[#7b5532]/35 bg-[#ecdcba] px-2.5 py-2">
                      <div className="flex h-9 w-9 items-center justify-center border border-[#7b5532]/45 bg-[#f7ebd1]">
                        <PixelSpriteIcon
                          spec={INGREDIENT_SPRITES[row.ingA]}
                          discovered={row.ingADiscovered}
                          sizeClass="h-7 w-7"
                          alt={ingALabel}
                        />
                      </div>
                      <span className="text-sm font-bold text-[#4a2b13]">+</span>
                      <div className="flex h-9 w-9 items-center justify-center border border-[#7b5532]/45 bg-[#f7ebd1]">
                        <PixelSpriteIcon
                          spec={INGREDIENT_SPRITES[row.ingB]}
                          discovered={row.ingBDiscovered}
                          sizeClass="h-7 w-7"
                          alt={ingBLabel}
                        />
                      </div>
                      {row.ingC && (
                        <>
                          <span className="text-sm font-bold text-[#4a2b13]">+</span>
                          <div className="flex h-9 w-9 items-center justify-center border border-[#7b5532]/45 bg-[#f7ebd1]">
                            <PixelSpriteIcon
                              spec={INGREDIENT_SPRITES[row.ingC]}
                              discovered={row.ingCDiscovered}
                              sizeClass="h-7 w-7"
                              alt={ingCLabel ?? '???'}
                            />
                          </div>
                        </>
                      )}
                      <span className="px-1 text-base font-bold text-[#5c2d1e]">→</span>
                      <div className="flex h-9 w-9 items-center justify-center border-2 border-[#6d4929]/75 bg-[#f9f0dc]">
                        <PixelSpriteIcon
                          spec={resultSprite}
                          discovered={row.recipeDiscovered}
                          sizeClass="h-7 w-7"
                          alt={recTitle}
                        />
                      </div>
                      {bagCount !== null && row.recipeDiscovered && (
                        <span className="ml-auto text-xs font-bold text-[#472b15]">
                          {en ? `In bag: ${bagCount}` : `Bolsa: ${bagCount}`}
                        </span>
                      )}
                    </div>

                    {/* Texto nítido dos ingredientes necessários */}
                    <div className="text-xs font-bold leading-snug text-[#2f1c0e] sm:text-sm">
                      {formulaParts.join(' + ')}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
