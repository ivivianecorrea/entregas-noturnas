import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CAULDRON_RECIPE_BOOK, INGREDIENT_LIST } from '../game/alchemy';
import { adaptControlPromptText } from '../game/inputMode';
import {
  drawPixelSprite,
  drawBlackSilhouetteSprite,
  INGREDIENT_SPRITES,
  RECIPE_RESULT_SPRITES,
  type PixelSpriteSpec,
} from '../game/ingredientSprites';
import {
  getRecipeBookCategoryIndexRows,
  getRecipeBookEntryCopy,
  getRecipeBookEntryForSpread,
  RECIPE_BOOK_CATEGORIES,
  type RecipeBookCategoryId,
  type RecipeBookCategoryMeta,
} from '../game/recipeBook';
import type {
  BestiaryPageScreenRect,
  HudSnapshot,
  IngredientId,
  PotionId,
  RecipeId,
} from '../game/types';

const CATEGORY_BY_ID: Record<RecipeBookCategoryId, RecipeBookCategoryMeta> =
  RECIPE_BOOK_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.id] = cat;
      return acc;
    },
    {} as Record<RecipeBookCategoryId, RecipeBookCategoryMeta>
  );

interface RecipeBookOverlayProps {
  hud: HudSnapshot;
  onRecipeBookPrevPage: () => void;
  onRecipeBookNextPage: () => void;
  onRecipeBookIndex: () => void;
  onRecipeBookJumpToSpread: (spread: number) => void;
  onRecipeBookCloseBook: () => void;
}

const COMPACT_BREAKPOINT_PX = 680;

function toPageBoxStyle(rect: BestiaryPageScreenRect): React.CSSProperties {
  return {
    left: `${rect.leftPct}%`,
    top: `${rect.topPct}%`,
    width: `${rect.widthPct}%`,
    height: `${rect.heightPct}%`,
  };
}

const PixelSpriteCanvas: React.FC<{
  spec: PixelSpriteSpec;
  discovered: boolean;
  sizeClass?: string;
  alt: string;
}> = ({ spec, discovered, sizeClass = 'h-12 w-12', alt }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);
    if (discovered) {
      drawPixelSprite(ctx, spec, 0, 0, 1);
    } else {
      drawBlackSilhouetteSprite(ctx, spec, 0, 0, 1, '#1a140f');
    }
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

export const RecipeBookOverlay: React.FC<RecipeBookOverlayProps> = ({
  hud,
  onRecipeBookPrevPage,
  onRecipeBookNextPage,
  onRecipeBookIndex,
  onRecipeBookJumpToSpread,
  onRecipeBookCloseBook,
}) => {
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const lang = hud.settings.language;
  const en = lang === 'en';
  const spread = hud.recipeBookSpread;
  const entry = spread === 0 ? null : getRecipeBookEntryForSpread(spread);

  const discoveredIngSet = useMemo(
    () => new Set<IngredientId>(hud.discoveredIngredients ?? []),
    [hud.discoveredIngredients]
  );
  const discoveredRecSet = useMemo(
    () => new Set<RecipeId>(hud.discoveredRecipes ?? []),
    [hud.discoveredRecipes]
  );

  const categoryRows = useMemo(
    () => getRecipeBookCategoryIndexRows(discoveredIngSet, discoveredRecSet, lang),
    [discoveredIngSet, discoveredRecSet, lang]
  );

  const entryCopy = entry
    ? getRecipeBookEntryCopy(entry, discoveredIngSet, discoveredRecSet, lang)
    : null;
  const catMeta = entry ? CATEGORY_BY_ID[entry.category] : null;
  const bounds = hud.recipeBookPageBounds;

  const knownRecipesCount = useMemo(
    () => CAULDRON_RECIPE_BOOK.filter((r) => discoveredRecSet.has(r.id)).length,
    [discoveredRecSet]
  );
  const knownIngredientsCount = useMemo(
    () => INGREDIENT_LIST.filter((i) => discoveredIngSet.has(i.id)).length,
    [discoveredIngSet]
  );

  const bagCount =
    entry?.kind === 'ingredient'
      ? hud.ingredients[entry.id] ?? 0
      : entry?.kind === 'recipe' && entry.category !== 'field'
      ? hud.craftedPotions[entry.id as PotionId] ?? 0
      : null;

  const isCompactViewport = viewportWidth < COMPACT_BREAKPOINT_PX;

  if (isCompactViewport) {
    return (
      <div
        className="pointer-events-auto fixed inset-x-3 bottom-28 top-14 z-20 mx-auto flex max-w-[460px] flex-col overflow-y-auto border-4 border-[#1f3a24] bg-[#f6edd7] p-4 font-pixel text-[#1a0d05] shadow-[6px_6px_0px_#000000]"
        role="region"
        aria-label={en ? 'Alchemy Recipe Book' : 'Livro de Receitas Alquímicas'}
      >
        <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-[#1f3a24]/50 pb-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[#2c4a32]">
            {entry && entryCopy
              ? `${entryCopy.categoryShort} · #${String(entry.number).padStart(2, '0')}`
              : en
              ? 'Recipes · Index'
              : 'Receitas · Índice'}
          </span>
          <div className="flex items-center gap-2">
            {spread > 0 && (
              <button
                type="button"
                onClick={onRecipeBookIndex}
                className="cursor-pointer whitespace-nowrap border-2 border-[#1f3a24] bg-[#e7d7b2] px-2 py-1 text-xs font-bold uppercase text-[#1a0d05]"
              >
                {en ? 'Index' : 'Índice'}
              </button>
            )}
            <button
              type="button"
              onClick={onRecipeBookCloseBook}
              className="cursor-pointer whitespace-nowrap border-2 border-[#1f3a24] bg-[#1f3a24] px-2 py-1 text-xs font-bold uppercase text-[#f6edd7]"
            >
              {en ? 'Close' : 'Fechar'}
            </button>
          </div>
        </div>

        {spread === 0 ? (
          <div className="flex flex-1 flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-wide text-[#1a0d05]">
                {en ? 'RECIPES' : 'RECEITAS'}
              </h2>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2c4a32]">
                {en ? 'Alchemy Grimoire' : 'Grimório Alquímico'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="border-2 border-[#1f3a24] bg-[#e7d7b2] px-2.5 py-2 text-center">
                <div className="text-base font-bold text-[#1a0d05]">
                  {knownRecipesCount}/{CAULDRON_RECIPE_BOOK.length}
                </div>
                <div className="text-[11px] font-bold uppercase text-[#2c4a32]">
                  {en ? 'Formulas' : 'Receitas'}
                </div>
              </div>
              <div className="border-2 border-[#1f3a24] bg-[#e7d7b2] px-2.5 py-2 text-center">
                <div className="text-base font-bold text-[#1a0d05]">
                  {knownIngredientsCount}/{INGREDIENT_LIST.length}
                </div>
                <div className="text-[11px] font-bold uppercase text-[#2c4a32]">
                  {en ? 'Materials' : 'Materiais'}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {categoryRows.map((row) => (
                <button
                  key={row.category.id}
                  type="button"
                  onClick={() => onRecipeBookJumpToSpread(row.startSpread)}
                  className="flex w-full cursor-pointer flex-col border-2 bg-[#e7d7b2] p-2.5 text-left transition-colors hover:bg-[#dec99b]"
                  style={{ borderColor: row.category.accentHex }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-sm font-bold"
                      style={{ color: row.category.accentHex }}
                    >
                      {row.category.title}
                    </span>
                    <span className="shrink-0 text-xs font-bold text-[#4f3520]">
                      {en ? 'Pp.' : 'Pág.'} {row.startSpread * 2}–{row.endSpread * 2 + 1}
                    </span>
                  </div>
                  <span className="mt-0.5 text-xs font-bold text-[#2b1a0c]">
                    {row.discoveredCount}/{row.totalCount}{' '}
                    {en ? 'discovered' : 'descobertos'}
                  </span>
                  <span className="mt-1 text-xs leading-snug text-[#4f3520]">
                    {row.category.subtitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : entry && entryCopy && catMeta ? (
          <div className="flex flex-1 flex-col gap-3">
            <div className="mx-auto flex w-48 -rotate-1 flex-col items-center border-2 border-[#6e7b52] bg-[#faf5e8] p-2.5 shadow-[3px_3px_0px_rgba(0,0,0,0.25)]">
              <div className="flex h-24 w-full items-center justify-center border border-[#4d5c38] bg-[#ede0c2]">
                <PixelSpriteCanvas
                  spec={
                    entry.kind === 'ingredient'
                      ? INGREDIENT_SPRITES[entry.id]
                      : RECIPE_RESULT_SPRITES[entry.id]
                  }
                  discovered={entryCopy.isDiscovered}
                  sizeClass="h-16 w-16"
                  alt={entryCopy.title}
                />
              </div>
              {entry.kind === 'recipe' && (
                <div className="mt-2 flex items-center justify-center gap-1.5 border border-[#6b5333] bg-[#e7d7b4] px-2 py-1.5">
                  {entryCopy.formulaParts.map((part, i) => (
                    <React.Fragment key={part.id + i}>
                      <div className="flex h-7 w-7 items-center justify-center border border-[#5c462b] bg-[#faf2de]">
                        <PixelSpriteCanvas
                          spec={INGREDIENT_SPRITES[part.id]}
                          discovered={part.discovered}
                          sizeClass="h-5 w-5"
                          alt={part.label}
                        />
                      </div>
                      {i < entryCopy.formulaParts.length - 1 && (
                        <span className="text-xs font-bold text-[#3b2412]">+</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}
              <span className="mt-2 text-center text-xs font-bold text-[#1a0d05]">
                {entryCopy.title}
              </span>
            </div>

            <div>
              <h2 className="text-base font-bold leading-snug text-[#1a0d05]">
                {entryCopy.title}
              </h2>
              <p className="mt-1 text-xs font-bold text-[#4f3520]">{entryCopy.subtitle}</p>
            </div>

            {entry.kind === 'recipe' && entryCopy.formulaParts.length > 0 && (
              <div className="border-2 border-[#6b5333]/60 bg-[#e7d7b2] px-2.5 py-2 text-xs font-bold text-[#241308]">
                {entryCopy.formulaParts.map((p) => p.label).join(' + ')}
              </div>
            )}

            <p className="border-t-2 border-[#1f3a24]/35 pt-2 text-xs leading-relaxed text-[#241308]">
              {entryCopy.loreText}
            </p>

            <div className="border-2 border-[#1f3a24] bg-[#e7d7b2] p-2.5">
              <div
                className="text-xs font-bold uppercase tracking-wide"
                style={{ color: catMeta.accentHex }}
              >
                {entryCopy.highlightTitle}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#1a0d05]">
                {adaptControlPromptText(entryCopy.highlightText, hud.activeControlMode, lang)}
              </p>
            </div>

            {bagCount !== null && (
              <div className="text-xs font-bold text-[#2c4a32]">
                {en ? `In bag: ${bagCount}` : `Na mochila: ${bagCount}`}
              </div>
            )}
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-2 border-t-2 border-[#1f3a24]/50 pt-3">
          <button
            type="button"
            disabled={spread <= 0}
            onClick={onRecipeBookPrevPage}
            className="min-h-[40px] cursor-pointer whitespace-nowrap border-2 border-[#1f3a24] bg-[#e7d7b2] px-3 py-1.5 text-xs font-bold text-[#1a0d05] disabled:opacity-40"
          >
            {en ? '< Prev. Pg' : '< Pág. Ant.'}
          </button>
          <span className="text-xs font-bold text-[#2c4a32]">
            {spread}/{hud.recipeBookTotalSpreads - 1}
          </span>
          <button
            type="button"
            disabled={spread >= hud.recipeBookTotalSpreads - 1}
            onClick={onRecipeBookNextPage}
            className="min-h-[40px] cursor-pointer whitespace-nowrap border-2 border-[#1f3a24] bg-[#e7d7b2] px-3 py-1.5 text-xs font-bold text-[#1a0d05] disabled:opacity-40"
          >
            {en ? 'Next Pg >' : 'Próx. Pág. >'}
          </button>
        </div>
      </div>
    );
  }

  if (!bounds) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden font-pixel text-[#1a0d05]"
      role="region"
      aria-label={en ? 'Alchemy Recipe Book' : 'Livro de Receitas Alquímicas'}
    >
      {/* LEFT PAGE OVERLAY (aligned over 3D leftPagePlane) */}
      <div
        className="pointer-events-none fixed flex flex-col justify-between overflow-hidden px-[1.4%] py-[1.4%]"
        style={toPageBoxStyle(bounds.left)}
      >
        {spread === 0 ? (
          <>
            <div className="flex flex-1 flex-col justify-center gap-2.5 px-2 text-left sm:gap-3">
              <div className="border-b-2 border-[#1f3a24]/70 pb-2 text-center">
                <h2 className="text-base font-bold tracking-wider text-[#1a0d05] lg:text-xl">
                  {en ? 'RECIPES' : 'RECEITAS'}
                </h2>
                <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[#2c4a32] lg:text-xs">
                  {en ? 'Alchemy Grimoire' : 'Grimório Alquímico'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className="border-2 border-[#1f3a24] bg-[#e7d7b2]/85 px-2 py-1.5 text-center">
                  <div className="text-sm font-bold leading-tight text-[#1a0d05] lg:text-base">
                    {knownRecipesCount}/{CAULDRON_RECIPE_BOOK.length}
                  </div>
                  <div className="mt-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#2c4a32] lg:text-[11px]">
                    {en ? 'Recipes' : 'Receitas'}
                  </div>
                </div>
                <div className="border-2 border-[#1f3a24] bg-[#e7d7b2]/85 px-2 py-1.5 text-center">
                  <div className="text-sm font-bold leading-tight text-[#1a0d05] lg:text-base">
                    {knownIngredientsCount}/{INGREDIENT_LIST.length}
                  </div>
                  <div className="mt-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#2c4a32] lg:text-[11px]">
                    {en ? 'Materials' : 'Materiais'}
                  </div>
                </div>
              </div>

              <ul className="space-y-1.5 text-[11px] leading-[1.42] text-[#241308] lg:text-[13px]">
                <li>
                  •{' '}
                  {en
                    ? 'Mix matching ingredients in the Cauldron to unlock new formulas.'
                    : 'Misture os ingredientes certos no Caldeirão para registrar novas receitas.'}
                </li>
                <li>
                  •{' '}
                  {en
                    ? 'Gather wild herbs, mushrooms, and tree fruits across the valley.'
                    : 'Colete ervas, cogumelos e frutos pelo vale para revelar materiais.'}
                </li>
                <li>
                  •{' '}
                  {en
                    ? 'Click the pages or scroll wheel to flip through formulas.'
                    : 'Clique nas páginas ou role o mouse para folhear o grimório.'}
                </li>
                <li>
                  •{' '}
                  {adaptControlPromptText(
                    en
                      ? 'Press [Q] to close or hold the recipe book in hand.'
                      : 'Aperte [Q] para fechar ou segurar o livro na mão.',
                    hud.activeControlMode,
                    lang
                  )}
                </li>
              </ul>
            </div>

            <div className="px-2 text-[11px] font-bold text-[#2c4a32] lg:text-xs">
              {en ? 'Pg. 0' : 'Pág. 0'}
            </div>
          </>
        ) : entry && entryCopy && catMeta ? (
          <>
            {/* Top header clearing 3D masking tape */}
            <div className="flex items-center justify-between gap-2 px-2 pt-0.5 text-[11px] font-bold uppercase tracking-wide text-[#2c4a32] lg:text-xs">
              <span className="truncate">{entryCopy.categoryShort}</span>
              <span className="shrink-0">#{String(entry.number).padStart(2, '0')}</span>
            </div>

            {/* Center remains transparent so 3D pixel specimen card, formula strip & wax seal show cleanly */}
            <div className="relative flex-1">
              <div className="absolute left-1/2 top-[80%] w-[60%] -translate-x-1/2 -translate-y-1/2 -rotate-[1.375deg] text-center">
                <span className="block break-words text-[10px] font-bold leading-[1.2] text-[#1a0d05] lg:text-xs">
                  {entryCopy.title}
                </span>
              </div>
            </div>

            <div className="px-2 text-[11px] font-bold text-[#2c4a32] lg:text-xs">
              {en ? 'Pg.' : 'Pág.'} {spread * 2}
            </div>
          </>
        ) : null}
      </div>

      {/* RIGHT PAGE OVERLAY (aligned over 3D rightPagePlane) */}
      <div
        className="pointer-events-none fixed flex flex-col justify-between overflow-hidden px-[1.4%] py-[1.4%]"
        style={toPageBoxStyle(bounds.right)}
      >
        {spread === 0 ? (
          <>
            <div className="flex min-h-0 flex-1 flex-col gap-1.5 px-2">
              <div className="shrink-0 border-b-2 border-[#1f3a24]/70 pb-1 text-center">
                <h2 className="text-sm font-bold tracking-wider text-[#1a0d05] lg:text-base">
                  {en ? 'INDEX' : 'ÍNDICE'}
                </h2>
                <p className="text-[9.5px] font-bold uppercase tracking-wide text-[#2c4a32] lg:text-[11px]">
                  {en ? 'Select a Section' : 'Selecione uma Seção'}
                </p>
              </div>

              <div className="pointer-events-auto flex min-h-0 flex-1 flex-col justify-evenly gap-1.5 overflow-y-auto py-1">
                {categoryRows.map((row) => (
                  <button
                    key={row.category.id}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      onRecipeBookJumpToSpread(row.startSpread);
                    }}
                    className="pointer-events-auto flex w-full shrink-0 cursor-pointer flex-col border-2 bg-[#e7d7b2]/92 px-2.5 py-1.5 text-left transition-colors hover:bg-[#dec99b] active:translate-y-[1px] lg:px-3 lg:py-2"
                    style={{ borderColor: row.category.accentHex }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className="truncate text-[11px] font-bold leading-tight lg:text-[13px]"
                        style={{ color: row.category.accentHex }}
                      >
                        {row.category.title}
                      </span>
                      <span className="shrink-0 text-[9.5px] font-bold text-[#4f3520] lg:text-[10.5px]">
                        {en ? 'Pp.' : 'Pág.'} {row.startSpread * 2}–{row.endSpread * 2 + 1}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="text-[9.5px] font-bold text-[#241308] lg:text-[10.5px]">
                        {row.discoveredCount}/{row.totalCount}{' '}
                        {en ? 'discovered' : 'descobertos'}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[9px] leading-tight text-[#4f3520] lg:text-[10.5px]">
                      {row.category.subtitle}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 px-2 text-[10px] font-bold text-[#2c4a32] lg:text-xs">
              <span className="truncate">
                {adaptControlPromptText(
                  en
                    ? 'Click page to flip · [Q] Close'
                    : 'Clique na página para folhear · [Q] Fechar',
                  hud.activeControlMode,
                  lang
                )}
              </span>
              <span className="shrink-0">{en ? 'Pg. 1' : 'Pág. 1'}</span>
            </div>
          </>
        ) : entry && entryCopy && catMeta ? (
          <>
            <div className="flex items-center justify-between gap-2 px-2 pt-0.5">
              {entryCopy.isDiscovered ? (
                <span
                  className="border-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide lg:text-[11px]"
                  style={{
                    borderColor: catMeta.accentHex,
                    color: catMeta.accentHex,
                  }}
                >
                  {entryCopy.categoryShort}
                </span>
              ) : (
                <span className="border-2 border-[#6a5844] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#5a4128] lg:text-[11px]">
                  {en ? 'Unknown' : 'Desconhecido'}
                </span>
              )}

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onRecipeBookIndex();
                }}
                className="pointer-events-auto cursor-pointer whitespace-nowrap border-2 border-[#1f3a24] bg-[#e7d7b2]/92 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1a0d05] transition-colors hover:bg-[#d8c495] lg:text-[11px]"
              >
                {en ? 'Index' : 'Índice'}
              </button>
            </div>

            <div className="flex flex-1 flex-col justify-center gap-2 px-2 py-1.5">
              <div>
                <h2 className="text-sm font-bold leading-snug text-[#1a0d05] lg:text-base">
                  {entryCopy.title}
                </h2>
                <p className="mt-1 text-[11px] font-bold leading-snug text-[#2c4a32] lg:text-xs">
                  {entryCopy.subtitle}
                </p>
              </div>

              {entry.kind === 'recipe' && entryCopy.formulaParts.length > 0 && (
                <div className="border-2 border-[#6b5333]/65 bg-[#e7d7b2]/85 px-2 py-1.5 text-[11px] font-bold leading-snug text-[#241308] lg:text-xs">
                  {entryCopy.formulaParts.map((part) => part.label).join(' + ')}
                </div>
              )}

              <div className="border-t-2 border-[#1f3a24]/35 pt-2">
                <p className="text-[11px] leading-[1.42] text-[#241308] lg:text-[12.5px]">
                  {entryCopy.loreText}
                </p>
              </div>

              <div className="border-2 border-[#1f3a24]/80 bg-[#e7d7b2]/85 px-2.5 py-2">
                <div
                  className="text-[10px] font-bold uppercase tracking-wide lg:text-xs"
                  style={{ color: catMeta.accentHex }}
                >
                  {entryCopy.highlightTitle}
                </div>
                <p className="mt-1 text-[11px] leading-[1.38] text-[#1a0d05] lg:text-[12px]">
                  {adaptControlPromptText(entryCopy.highlightText, hud.activeControlMode, lang)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 px-2 text-[11px] font-bold text-[#2c4a32] lg:text-xs">
              <span>
                {bagCount !== null
                  ? en
                    ? `In bag: ${bagCount}`
                    : `Na mochila: ${bagCount}`
                  : ''}
              </span>
              <span>
                {en ? 'Pg.' : 'Pág.'} {spread * 2 + 1}
              </span>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};
