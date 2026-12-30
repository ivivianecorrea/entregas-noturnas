import React from 'react';
import type { GameLanguage } from '../game/i18n';
import {
  BODY_COLOR_PRESETS,
  DEFAULT_BODY_COLOR_ID,
  DEFAULT_HAT_COLOR_ID,
  getBodyColorPreset,
  getHatColorPreset,
  HAT_COLOR_PRESETS,
  type BodyColorId,
  type HatColorId,
} from '../game/playerAppearance';

interface MirrorAppearancePanelProps {
  language: GameLanguage;
  hatColor?: HatColorId;
  bodyColor?: BodyColorId;
  onSelectHatColor: (hatColor: HatColorId) => void;
  onSelectBodyColor: (bodyColor: BodyColorId) => void;
}

const HAT_SWATCH_BG_CLASS: Record<HatColorId, string> = {
  crimson: 'bg-[#a61c2a]',
  mist_blue: 'bg-[#3f6f99]',
  purple: 'bg-[#6f3d8f]',
  moss_green: 'bg-[#486e3b]',
  amber: 'bg-[#b87f24]',
  antique_rose: 'bg-[#9c4e64]',
  wine: 'bg-[#6e1e36]',
  slate_blue: 'bg-[#526278]',
};

const BODY_SWATCH_BG_CLASS: Record<BodyColorId, string> = {
  plum: 'bg-[#3f2c47]',
  charcoal: 'bg-[#3b3c42]',
  midnight: 'bg-[#2b3954]',
  pine: 'bg-[#2d4537]',
  espresso: 'bg-[#4a352a]',
  burgundy: 'bg-[#522936]',
  slate: 'bg-[#444f5c]',
  sage: 'bg-[#4c5749]',
};

export const MirrorAppearancePanel: React.FC<MirrorAppearancePanelProps> = ({
  language,
  hatColor = DEFAULT_HAT_COLOR_ID,
  bodyColor = DEFAULT_BODY_COLOR_ID,
  onSelectHatColor,
  onSelectBodyColor,
}) => {
  const en = language === 'en';
  const activeHat = getHatColorPreset(hatColor);
  const activeBody = getBodyColorPreset(bodyColor);

  return (
    <div className="pointer-events-none fixed bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+4.5rem))] right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex max-w-[calc(100vw-1.5rem)] items-center justify-end">
      <aside
        data-mirror-appearance-panel="true"
        aria-label={en ? 'Character Colors' : 'Cores do Personagem'}
        className="pointer-events-auto ps1-title-panel font-pixel max-h-full w-[clamp(10rem,26vw,13rem)] max-w-full select-none overflow-y-auto p-2 sm:p-2.5 md:p-3"
      >
      <div className="ps1-title-divider border-b pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#ffd966] [text-shadow:1px_1px_0px_#000000] sm:text-xs">
        {en ? 'Co-op Look' : 'Visual Co-op'}
      </div>

      {/* Mushroom Hat Cap Color */}
      <div className="mt-2.5">
        <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase text-white sm:text-[11px]">
          <span>{en ? 'Hat' : 'Chapéu'}</span>
          <span className="truncate text-[#ffd966]">
            {en ? activeHat.labelEn : activeHat.labelPt}
          </span>
        </div>
        <div
          className="mt-1.5 grid grid-cols-4 gap-1.5"
          role="group"
          aria-label={en ? 'Mushroom hat color' : 'Cor do chapéu de cogumelo'}
        >
          {HAT_COLOR_PRESETS.map((preset) => {
            const selected = preset.id === hatColor;
            const label = en ? preset.labelEn : preset.labelPt;
            return (
              <button
                key={preset.id}
                type="button"
                data-hat-color={preset.id}
                aria-label={label}
                aria-pressed={selected}
                title={label}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectHatColor(preset.id);
                }}
                className={`${HAT_SWATCH_BG_CLASS[preset.id]} h-7 w-full cursor-pointer border-2 transition-transform active:scale-95 sm:h-8 ${
                  selected
                    ? 'scale-105 border-[#ffd966] shadow-[0_0_0_1px_#000000,2px_2px_0px_#000000]'
                    : 'border-white/50 shadow-[1px_1px_0px_#000000] hover:border-white'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Character Body Color */}
      <div className="mt-3">
        <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase text-white sm:text-[11px]">
          <span>{en ? 'Body' : 'Corpo'}</span>
          <span className="truncate text-[#ffd966]">
            {en ? activeBody.labelEn : activeBody.labelPt}
          </span>
        </div>
        <div
          className="mt-1.5 grid grid-cols-4 gap-1.5"
          role="group"
          aria-label={en ? 'Character body color' : 'Cor do corpo do personagem'}
        >
          {BODY_COLOR_PRESETS.map((preset) => {
            const selected = preset.id === bodyColor;
            const label = en ? preset.labelEn : preset.labelPt;
            return (
              <button
                key={preset.id}
                type="button"
                data-body-color={preset.id}
                aria-label={label}
                aria-pressed={selected}
                title={label}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectBodyColor(preset.id);
                }}
                className={`${BODY_SWATCH_BG_CLASS[preset.id]} h-7 w-full cursor-pointer border-2 transition-transform active:scale-95 sm:h-8 ${
                  selected
                    ? 'scale-105 border-[#ffd966] shadow-[0_0_0_1px_#000000,2px_2px_0px_#000000]'
                    : 'border-white/50 shadow-[1px_1px_0px_#000000] hover:border-white'
                }`}
              />
            );
          })}
        </div>
      </div>
      </aside>
    </div>
  );
};
