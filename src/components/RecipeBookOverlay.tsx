import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  getRecipeBookLeftCardLabel,
  getRecipeBookPageSafeInsets,
  getRecipeBookRightPageModel,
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

function toSafeInsetStyle(side: 'left' | 'right'): React.CSSProperties {
  const insets = getRecipeBookPageSafeInsets(side);
  return {
    top: `${insets.topPct}%`,
    bottom: `${insets.bottomPct}%`,
    left: `${insets.leftPct}%`,
    right: `${insets.rightPct}%`,
  };
}

const PixelSpriteCanvas: React.FC<{
  spec: PixelSpriteSpec;
  discovered: boolean;
  sizeClass?: string;
  alt: string;
}> = ({ spec, discovered, sizeClass = 'h-12 w-12', alt }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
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
  const leftCardLabel = entry
    ? getRecipeBookLeftCardLabel(entry, discoveredIngSet, discoveredRecSet, lang)
    : null;
  const rightPageModel = entry
    ? getRecipeBookRightPageModel(entry, discoveredIngSet, discoveredRecSet, lang)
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
        className="pointer-events-auto fixed inset-x-3 bottom-28 top-14 z-20 mx-auto flex max-w-[460px] flex-col overflow-y-auto overflow-x-hidden border-4 border-[#1f3a24] bg-[#f6edd7] p-4 font-pixel text-[#1a0d05] shadow-[6px_6px_0px_#000000]"
        role="region"
        aria-label={en ? 'Alchemy Recipe Book' : 'Livro de Receitas Alquímicas'}
      >
        <div className="mb-3 flex min-w-0 w-full items-center justify-between gap-2 border-b-2 border-[#1f3a24]/50 pb-2">
          <span className="min-w-0 truncate text-xs font-bold uppercase tracking-wide text-[#2c4a32]">
            {entry && entryCopy
              ? `${entryCopy.categoryShort} · #${String(entry.number).padStart(2, '0')}`
              : en
              ? 'Recipes · Index'
              : 'Receitas · Índice'}
          </span>
          <div className="flex shrink-0 items-center gap-2">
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
          <div className="flex min-w-0 w-full flex-1 flex-col gap-3">
            <div className="min-w-0 w-full">
              <h2 className="break-words text-lg font-bold tracking-wide text-[#1a0d05]">
                {en ? 'RECIPES' : 'RECEITAS'}
              </h2>
              <p className="break-words text-xs font-bold uppercase tracking-wider text-[#2c4a32]">
                {en ? 'Alchemy Grimoire' : 'Grimório Alquímico'}
              </p>
            </div>

            <div className="grid min-w-0 w-full grid-cols-2 gap-2">
              <div className="min-w-0 overflow-hidden border-2 border-[#1f3a24] bg-[#e7d7b2] px-2 py-2 text-center">
                <div className="text-base font-bold text-[#1a0d05]">
                  {knownRecipesCount}/{CAULDRON_RECIPE_BOOK.length}
                </div>
                <div className="break-words text-[11px] font-bold uppercase text-[#2c4a32]">
                  {en ? 'Formulas' : 'Receitas'}
                </div>
              </div>
              <div className="min-w-0 overflow-hidden border-2 border-[#1f3a24] bg-[#e7d7b2] px-2 py-2 text-center">
                <div className="text-base font-bold text-[#1a0d05]">
                  {knownIngredientsCount}/{INGREDIENT_LIST.length}
                </div>
                <div className="break-words text-[11px] font-bold uppercase text-[#2c4a32]">
                  {en ? 'Materials' : 'Materiais'}
                </div>
              </div>
            </div>

            <div className="min-w-0 w-full space-y-2">
              {categoryRows.map((row) => (
                <button
                  key={row.category.id}
                  type="button"
                  onClick={() => onRecipeBookJumpToSpread(row.startSpread)}
                  className="flex min-w-0 w-full cursor-pointer flex-col border-2 bg-[#e7d7b2] p-2.5 text-left transition-colors hover:bg-[#dec99b]"
                  style={{ borderColor: row.category.accentHex }}
                >
                  <div className="flex min-w-0 w-full items-center justify-between gap-2">
                    <span
                      className="min-w-0 break-words text-sm font-bold"
                      style={{ color: row.category.accentHex }}
                    >
                      {row.category.title}
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-xs font-bold text-[#4f3520]">
                      {en ? 'Pp.' : 'Pág.'} {row.startSpread * 2}–{row.endSpread * 2 + 1}
                    </span>
                  </div>
                  <span className="mt-0.5 min-w-0 break-words text-xs font-bold text-[#2b1a0c]">
                    {row.discoveredCount}/{row.totalCount}{' '}
                    {en ? 'discovered' : 'descobertos'}
                  </span>
                  <span className="mt-1 min-w-0 break-words [overflow-wrap:anywhere] text-xs leading-snug text-[#4f3520]">
                    {row.category.subtitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : entry && entryCopy && leftCardLabel && rightPageModel && catMeta ? (
          <div className="flex min-w-0 w-full flex-1 flex-col gap-3.5">
            <div className="mx-auto flex w-64 max-w-full -rotate-1 flex-col items-center border-2 border-[#6e7b52] bg-[#faf5e8] p-2.5 shadow-[3px_3px_0px_rgba(0,0,0,0.25)]">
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
                <div className="mt-2 flex max-w-full flex-wrap items-center justify-center gap-1.5 border border-[#6b5333] bg-[#e7d7b4] px-2 py-1.5">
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
              {leftCardLabel.kind === 'recipe' ? (
                <div className="mt-2 flex min-w-0 w-full flex-wrap items-center justify-center gap-x-1 gap-y-0.5 text-center text-[11px] font-bold leading-snug text-[#1a0d05]">
                  {leftCardLabel.parts.map((part, i) => (
                    <React.Fragment key={part.id + i}>
                      <span className="max-w-full break-words">{part.label}</span>
                      {i < leftCardLabel.parts.length - 1 && (
                        <span aria-hidden="true" className="text-[#4f3520]">
                          +
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                <span className="mt-2 w-full break-words [overflow-wrap:anywhere] text-center text-xs font-bold text-[#1a0d05]">
                  {leftCardLabel.text}
                </span>
              )}
            </div>

            <div className="min-w-0 w-full">
              <h2 className="break-words [overflow-wrap:anywhere] text-base font-bold leading-snug text-[#1a0d05]">
                {rightPageModel.title}
              </h2>
              {rightPageModel.subtitle !== null && (
                <p className="mt-1 break-words [overflow-wrap:anywhere] text-xs font-bold text-[#4f3520]">
                  {rightPageModel.subtitle}
                </p>
              )}
            </div>

            <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] border-t-2 border-[#1f3a24]/35 pt-2.5 text-xs leading-relaxed text-[#241308]">
              {rightPageModel.loreText}
            </p>

            <div className="min-w-0 w-full border-2 border-[#1f3a24] bg-[#e7d7b2] p-3">
              <div
                className="break-words text-xs font-bold uppercase tracking-wide"
                style={{ color: catMeta.accentHex }}
              >
                {rightPageModel.highlightTitle}
              </div>
              <p className="mt-1.5 break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-[#1a0d05]">
                {adaptControlPromptText(rightPageModel.highlightText, hud.activeControlMode, lang)}
              </p>
            </div>

            {bagCount !== null && (
              <div className="min-w-0 w-full break-words text-xs font-bold text-[#2c4a32]">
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
        className="pointer-events-none fixed overflow-hidden"
        style={toPageBoxStyle(bounds.left)}
      >
        <div
          className="pointer-events-none absolute flex flex-col justify-between overflow-hidden"
          style={toSafeInsetStyle('left')}
        >
          {spread === 0 ? (
            <>
              <div className="min-h-0 min-w-0 w-full flex-1 overflow-y-auto pr-0.5">
                <div className="flex min-h-full min-w-0 w-full flex-col justify-center gap-2 text-left sm:gap-2.5">
                  <div className="min-w-0 w-full border-b-2 border-[#1f3a24]/70 pb-1.5 text-center">
                    <h2 className="break-words text-sm font-bold tracking-wider text-[#1a0d05] lg:text-lg">
                      {en ? 'RECIPES' : 'RECEITAS'}
                    </h2>
                    <p className="mt-0.5 break-words text-[10px] font-bold uppercase tracking-wider text-[#2c4a32] lg:text-xs">
                      {en ? 'Alchemy Grimoire' : 'Grimório Alquímico'}
                    </p>
                  </div>

                  <div className="grid min-w-0 w-full grid-cols-2 gap-1.5">
                    <div className="min-w-0 overflow-hidden border-2 border-[#1f3a24] bg-[#e7d7b2]/85 px-1.5 py-1.5 text-center">
                      <div className="text-xs font-bold leading-tight text-[#1a0d05] lg:text-base">
                        {knownRecipesCount}/{CAULDRON_RECIPE_BOOK.length}
                      </div>
                      <div className="mt-0.5 break-words text-[8.5px] font-bold uppercase leading-tight tracking-wide text-[#2c4a32] lg:text-[10.5px]">
                        {en ? 'Recipes' : 'Receitas'}
                      </div>
                    </div>
                    <div className="min-w-0 overflow-hidden border-2 border-[#1f3a24] bg-[#e7d7b2]/85 px-1.5 py-1.5 text-center">
                      <div className="text-xs font-bold leading-tight text-[#1a0d05] lg:text-base">
                        {knownIngredientsCount}/{INGREDIENT_LIST.length}
                      </div>
                      <div className="mt-0.5 break-words text-[8.5px] font-bold uppercase leading-tight tracking-wide text-[#2c4a32] lg:text-[10.5px]">
                        {en ? 'Materials' : 'Materiais'}
                      </div>
                    </div>
                  </div>

                  <ul className="min-w-0 w-full space-y-1 text-[10px] leading-[1.38] text-[#241308] lg:space-y-1.5 lg:text-[12px]">
                    <li className="min-w-0 break-words [overflow-wrap:anywhere]">
                      •{' '}
                      {en
                        ? 'Mix matching ingredients in the Cauldron to unlock new formulas.'
                        : 'Misture os ingredientes certos no Caldeirão para registrar novas receitas.'}
                    </li>
                    <li className="min-w-0 break-words [overflow-wrap:anywhere]">
                      •{' '}
                      {en
                        ? 'Gather wild herbs, mushrooms, and tree fruits across the valley.'
                        : 'Colete ervas, cogumelos e frutos pelo vale para revelar materiais.'}
                    </li>
                    <li className="min-w-0 break-words [overflow-wrap:anywhere]">
                      •{' '}
                      {en
                        ? 'Click the pages or scroll wheel to flip through formulas.'
                        : 'Clique nas páginas ou role o mouse para folhear o grimório.'}
                    </li>
                    <li className="min-w-0 break-words [overflow-wrap:anywhere]">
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
              </div>

              <div className="shrink-0 min-w-0 w-full pt-1 text-[10px] font-bold text-[#2c4a32] lg:text-xs">
                {en ? 'Pg. 0' : 'Pág. 0'}
              </div>
            </>
          ) : entry && entryCopy && catMeta ? (
            <>
              {/* Top header strictly inside upper-left safe margin & clearing 3D masking tape */}
              <div className="flex shrink-0 min-w-0 w-full items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide text-[#2c4a32] lg:text-xs">
                <span className="min-w-0 truncate">{entryCopy.categoryShort}</span>
                <span className="shrink-0 whitespace-nowrap">
                  #{String(entry.number).padStart(2, '0')}
                </span>
              </div>

              {/* Center remains transparent so 3D pixel specimen card, formula strip & wax seal show cleanly */}
              <div className="min-h-0 flex-1" />

              <div className="shrink-0 min-w-0 w-full pt-1 text-[10px] font-bold text-[#2c4a32] lg:text-xs">
                {en ? 'Pg.' : 'Pág.'} {spread * 2}
              </div>
            </>
          ) : null}
        </div>

        {/* Tilted specimen label locked cleanly inside the 3D specimen card bottom cream strip */}
        {spread > 0 && entry && entryCopy && leftCardLabel && catMeta && (
          <div className="pointer-events-none absolute left-1/2 top-[73%] flex max-h-[10.8%] w-[54%] max-w-[54%] -translate-x-1/2 -translate-y-1/2 -rotate-[1.375deg] items-center justify-center overflow-hidden px-1 text-center">
            {leftCardLabel.kind === 'recipe' ? (
              <div
                className={`flex min-w-0 w-full flex-wrap items-center justify-center gap-x-1 gap-y-0.5 text-center font-bold text-[#1a0d05] ${
                  leftCardLabel.parts.length >= 3
                    ? 'text-[7.5px] leading-[1.16] sm:text-[8.5px] lg:text-[9.5px]'
                    : 'text-[8.5px] leading-[1.2] sm:text-[9.5px] lg:text-[10.5px]'
                }`}
              >
                {leftCardLabel.parts.map((part, i) => (
                  <React.Fragment key={part.id + i}>
                    <span className="max-w-full break-words">{part.label}</span>
                    {i < leftCardLabel.parts.length - 1 && (
                      <span aria-hidden="true" className="text-[#4f3520]">
                        +
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            ) : (
              <span className="block w-full break-words [overflow-wrap:anywhere] text-[9.5px] font-bold leading-[1.18] text-[#1a0d05] lg:text-[11.5px]">
                {leftCardLabel.text}
              </span>
            )}
          </div>
        )}
      </div>

      {/* RIGHT PAGE OVERLAY (aligned over 3D rightPagePlane) */}
      <div
        className="pointer-events-none fixed overflow-hidden"
        style={toPageBoxStyle(bounds.right)}
      >
        <div
          className="pointer-events-none absolute flex flex-col justify-between overflow-hidden"
          style={toSafeInsetStyle('right')}
        >
          {spread === 0 ? (
            <>
              <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col gap-1.5">
                <div className="shrink-0 min-w-0 w-full border-b-2 border-[#1f3a24]/70 pb-1 text-center">
                  <h2 className="break-words text-sm font-bold tracking-wider text-[#1a0d05] lg:text-base">
                    {en ? 'INDEX' : 'ÍNDICE'}
                  </h2>
                  <p className="break-words text-[9px] font-bold uppercase tracking-wide text-[#2c4a32] lg:text-[10.5px]">
                    {en ? 'Select a Section' : 'Selecione uma Seção'}
                  </p>
                </div>

                <div className="pointer-events-auto flex min-h-0 min-w-0 w-full flex-1 flex-col justify-evenly gap-1.5 overflow-y-auto py-0.5">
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
                      className="pointer-events-auto flex min-w-0 w-full shrink-0 cursor-pointer flex-col border-2 bg-[#e7d7b2]/92 px-2 py-1 text-left transition-colors hover:bg-[#dec99b] active:translate-y-[1px] lg:px-2.5 lg:py-1.5"
                      style={{ borderColor: row.category.accentHex }}
                    >
                      <div className="flex min-w-0 w-full items-baseline justify-between gap-2">
                        <span
                          className="min-w-0 truncate text-[10.5px] font-bold leading-tight lg:text-[12.5px]"
                          style={{ color: row.category.accentHex }}
                        >
                          {row.category.title}
                        </span>
                        <span className="shrink-0 whitespace-nowrap text-[9px] font-bold text-[#4f3520] lg:text-[10.5px]">
                          {en ? 'Pp.' : 'Pág.'} {row.startSpread * 2}–{row.endSpread * 2 + 1}
                        </span>
                      </div>
                      <div className="mt-0.5 flex min-w-0 w-full items-center justify-between gap-2">
                        <span className="min-w-0 break-words text-[9px] font-bold text-[#241308] lg:text-[10.5px]">
                          {row.discoveredCount}/{row.totalCount}{' '}
                          {en ? 'discovered' : 'descobertos'}
                        </span>
                      </div>
                      <p className="mt-0.5 min-w-0 w-full whitespace-normal break-words [overflow-wrap:anywhere] text-[8.5px] leading-[1.28] text-[#4f3520] lg:text-[10px]">
                        {row.category.subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex shrink-0 min-w-0 w-full items-center justify-between gap-2 pt-1 text-[9.5px] font-bold text-[#2c4a32] lg:text-[11px]">
                <span className="min-w-0 truncate">
                  {adaptControlPromptText(
                    en
                      ? 'Click page to flip · [Q] Close'
                      : 'Clique na página para folhear · [Q] Fechar',
                    hud.activeControlMode,
                    lang
                  )}
                </span>
                <span className="shrink-0 whitespace-nowrap">{en ? 'Pg. 1' : 'Pág. 1'}</span>
              </div>
            </>
          ) : entry && entryCopy && rightPageModel && catMeta ? (
            <>
              <div className="flex shrink-0 min-w-0 w-full items-center justify-between gap-2">
                {rightPageModel.isDiscovered ? (
                  <span
                    className="min-w-0 truncate border-2 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide lg:px-2 lg:text-[11px]"
                    style={{
                      borderColor: catMeta.accentHex,
                      color: catMeta.accentHex,
                    }}
                  >
                    {rightPageModel.categoryShort}
                  </span>
                ) : (
                  <span className="min-w-0 truncate border-2 border-[#6a5844] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#5a4128] lg:px-2 lg:text-[11px]">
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
                  className="pointer-events-auto shrink-0 cursor-pointer whitespace-nowrap border-2 border-[#1f3a24] bg-[#e7d7b2]/92 px-2 py-0.5 text-[9.5px] font-bold uppercase text-[#1a0d05] transition-colors hover:bg-[#d8c495] lg:px-2.5 lg:text-[11px]"
                >
                  {en ? 'Index' : 'Índice'}
                </button>
              </div>

              <div className="min-h-0 min-w-0 w-full flex-1 overflow-y-auto py-1">
                <div className="flex min-h-full min-w-0 w-full flex-col justify-center gap-2.5 lg:gap-3.5">
                  <div className="min-w-0 w-full">
                    <h2 className="break-words [overflow-wrap:anywhere] text-sm font-bold leading-snug text-[#1a0d05] lg:text-[17px]">
                      {rightPageModel.title}
                    </h2>
                    {rightPageModel.subtitle !== null && (
                      <p className="mt-1 break-words [overflow-wrap:anywhere] text-[10.5px] font-bold leading-snug text-[#2c4a32] lg:text-xs">
                        {rightPageModel.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0 w-full border-t-2 border-[#1f3a24]/35 pt-2.5">
                    <p className="break-words [overflow-wrap:anywhere] text-[11px] leading-[1.45] text-[#241308] lg:text-[13px]">
                      {rightPageModel.loreText}
                    </p>
                  </div>

                  <div className="min-w-0 w-full border-2 border-[#1f3a24]/80 bg-[#e7d7b2]/85 px-2.5 py-2 lg:px-3 lg:py-2.5">
                    <div
                      className="break-words text-[10px] font-bold uppercase tracking-wide lg:text-xs"
                      style={{ color: catMeta.accentHex }}
                    >
                      {rightPageModel.highlightTitle}
                    </div>
                    <p className="mt-1 break-words [overflow-wrap:anywhere] text-[10.5px] leading-[1.42] text-[#1a0d05] lg:text-[12.5px]">
                      {adaptControlPromptText(
                        rightPageModel.highlightText,
                        hud.activeControlMode,
                        lang
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 min-w-0 w-full items-center justify-between gap-2 pt-1 text-[10px] font-bold text-[#2c4a32] lg:text-xs">
                <span className="min-w-0 truncate">
                  {bagCount !== null
                    ? en
                      ? `In bag: ${bagCount}`
                      : `Na mochila: ${bagCount}`
                    : ''}
                </span>
                <span className="shrink-0 whitespace-nowrap">
                  {en ? 'Pg.' : 'Pág.'} {spread * 2 + 1}
                </span>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
