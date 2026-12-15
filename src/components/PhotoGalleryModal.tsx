import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatDefaultPolaroidDateStamp,
  formatRealCalendarDateStamp,
  POLAROID_DATE_STAMP_MAX_LENGTH,
  POLAROID_MEMO_MAX_LENGTH,
} from '../game/bestiary';
import type { HudSnapshot, PolaroidGalleryItem } from '../game/types';

interface PhotoGalleryModalProps {
  hud: HudSnapshot;
  onSelectPhoto: (id: string) => void;
  onSaveMemo: (id: string, memo: string, dateStamp: string) => void;
  onResetMemo: (id: string) => void;
  onClose: () => void;
}

type GalleryFilter = 'all' | 'bestiary' | 'scenic';

export const PhotoGalleryModal: React.FC<PhotoGalleryModalProps> = ({
  hud,
  onSelectPhoto,
  onSaveMemo,
  onResetMemo,
  onClose,
}) => {
  const en = hud.settings.language === 'en';
  const backdropPointerDownRef = useRef(false);
  const open = hud.mode === 'playing' && hud.activeOverlay === 'gallery';

  const items = hud.photoGalleryItems;
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [memoDraft, setMemoDraft] = useState('');
  const [dateDraft, setDateDraft] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.kind === filter);
  }, [items, filter]);

  const selectedItem: PolaroidGalleryItem | null = useMemo(() => {
    if (items.length === 0) return null;
    if (hud.photoGallerySelectedId) {
      const exact = items.find((item) => item.id === hud.photoGallerySelectedId);
      if (exact) return exact;
    }
    return filteredItems[0] ?? items[0] ?? null;
  }, [items, filteredItems, hud.photoGallerySelectedId]);

  const selectedId = selectedItem?.id ?? null;

  const selectedMemo = selectedItem?.customMemo;
  const selectedDateStamp = selectedItem?.dateStamp;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      setFilter((prev) => (prev === 'all' ? prev : 'all'));
      setJustSaved((prev) => (prev ? false : prev));
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (selectedId !== null) {
      const nextMemo = selectedMemo ?? '';
      const nextDate = selectedDateStamp ?? '';
      setMemoDraft((prev) => (prev === nextMemo ? prev : nextMemo));
      setDateDraft((prev) => (prev === nextDate ? prev : nextDate));
    } else {
      setMemoDraft((prev) => (prev === '' ? prev : ''));
      setDateDraft((prev) => (prev === '' ? prev : ''));
    }
    setJustSaved((prev) => (prev ? false : prev));
  }, [open, selectedId, selectedMemo, selectedDateStamp]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const active = document.activeElement;
        if (
          active instanceof HTMLInputElement ||
          active instanceof HTMLTextAreaElement
        ) {
          e.preventDefault();
          e.stopPropagation();
          active.blur();
          return;
        }
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [open]);

  if (!open) return null;

  const creatureCount = items.filter((it) => it.kind === 'bestiary').length;
  const scenicCount = items.filter((it) => it.kind === 'scenic').length;

  const navPool = filteredItems.length > 0 ? filteredItems : items;
  const activeNavIndex = selectedItem
    ? navPool.findIndex((it) => it.id === selectedItem.id)
    : -1;

  const handleStep = (delta: number) => {
    if (navPool.length === 0) return;
    const base = activeNavIndex >= 0 ? activeNavIndex : 0;
    const nextIdx = (base + delta + navPool.length) % navPool.length;
    onSelectPhoto(navPool[nextIdx].id);
  };

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedItem) return;
    onSaveMemo(selectedItem.id, memoDraft, dateDraft);
    setJustSaved(true);
  };

  const handleReset = () => {
    if (!selectedItem) return;
    onResetMemo(selectedItem.id);
    setJustSaved(true);
  };

  const gameNowStamp = formatDefaultPolaroidDateStamp(
    hud.day,
    hud.clockText,
    hud.settings.language
  );
  const realTodayStamp = formatRealCalendarDateStamp(new Date(), hud.settings.language);

  const previewMemo = memoDraft.trim() || selectedItem?.defaultCaption || '';
  const previewStamp =
    dateDraft.trim() || selectedItem?.defaultDateStamp || selectedItem?.badge || '';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-6 backdrop-blur-[2px]"
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropPointerDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropPointerDownRef.current = false;
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={en ? 'Cabin Photo Gallery Board' : 'Mural de Fotos da Cabana'}
        className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-[#382113] border-4 border-[#1b0e07] shadow-[0_24px_60px_rgba(0,0,0,0.8)] text-[#231409]"
      >
        {/* Wooden Gallery Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#4a2b18] border-b-2 border-[#231208] text-[#f5e7c9]">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="inline-block w-3 h-3 bg-[#d6a84e] border border-[#241309] shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold tracking-wider uppercase text-[#fff1d4] truncate">
                {en ? 'Cabin Polaroid Gallery' : 'Mural de Polaroids da Cabana'}
              </h2>
              <p className="text-xs text-[#e5cba0]">
                {items.length > 0
                  ? en
                    ? `${items.length} pinned · ${creatureCount} bestiary · ${scenicCount} scenic`
                    : `${items.length} fixadas · ${creatureCount} bestiário · ${scenicCount} paisagens`
                  : en
                  ? 'No Polaroids pinned yet'
                  : 'Nenhuma Polaroid fixada ainda'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <div className="flex border border-[#241208] bg-[#2a170c]">
                {(
                  [
                    ['all', en ? `All (${items.length})` : `Todas (${items.length})`],
                    ['bestiary', en ? `Bestiary (${creatureCount})` : `Bestiário (${creatureCount})`],
                    ['scenic', en ? `Scenic (${scenicCount})` : `Paisagens (${scenicCount})`],
                  ] as const
                ).map(([key, label]) => {
                  const active = filter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      className={`min-h-[40px] px-2.5 text-[11px] font-bold uppercase tracking-wide cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#e7d4ae] text-[#1f1108]'
                          : 'text-[#d9be90] hover:bg-[#3d2314]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 bg-[#6e3a20] hover:bg-[#824527] text-[#fff2d9] border border-[#241208] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              {en ? 'Close [ESC]' : 'Fechar [ESC]'}
            </button>
          </div>
        </header>

        {/* Corkboard Body */}
        <div className="flex-1 min-h-0 overflow-hidden p-3 sm:p-4 polaroid-cork-surface">
          {items.length === 0 ? (
            <div className="h-full min-h-[260px] flex items-center justify-center p-4">
              <div className="max-w-md w-full bg-[#f5e9cb] border-2 border-[#7b5d38] shadow-[6px_8px_0_rgba(32,18,8,0.45)] p-6 text-center relative">
                <span
                  className="inline-block w-3.5 h-3.5 rounded-full bg-[#b52e27] border border-[#5f1410] mb-3"
                  aria-hidden="true"
                />
                <h3 className="text-base font-bold uppercase tracking-wider text-[#24140a] mb-2">
                  {en ? 'No Polaroids Pinned Yet' : 'Nenhuma Foto Fixada Ainda'}
                </h3>
                <p className="text-sm text-[#4a2e18] leading-relaxed">
                  {en
                    ? 'Take your Polaroid Camera [X] into the forest or town and snap shots of creatures, residents, or scenery. Every developed print appears here so you can write memos and stamp dates!'
                    : 'Leve a Câmera Polaroid [X] pela floresta ou cidade para fotografar seres, moradores ou paisagens. Cada foto revelada aparece aqui para você escrever notas à mão e carimbar datas!'}
                </p>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: Pinned Polaroid Grid */}
              <div className="lg:col-span-7 min-h-0 overflow-y-auto pr-1">
                {filteredItems.length === 0 ? (
                  <div className="bg-[#f5e9cb] border-2 border-[#7b5d38] p-5 text-center text-sm font-bold text-[#3f2614]">
                    {en
                      ? 'No Polaroids in this filter yet.'
                      : 'Nenhuma Polaroid nesta categoria ainda.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pb-1">
                    {filteredItems.map((item, idx) => {
                      const isSelected = selectedItem?.id === item.id;
                      const tiltClass =
                        idx % 3 === 0
                          ? '-rotate-[1.2deg]'
                          : idx % 3 === 1
                          ? 'rotate-[1.1deg]'
                          : '-rotate-[0.4deg]';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectPhoto(item.id)}
                          className={`group relative text-left bg-[#f8f2e4] p-2 pb-2.5 border-2 transition-transform cursor-pointer shadow-[4px_6px_0_rgba(24,13,5,0.42)] ${tiltClass} ${
                            isSelected
                              ? 'border-[#b8322c] ring-2 ring-[#ffe3a3] scale-[1.02] z-10'
                              : 'border-[#9c8a6c] hover:scale-[1.02] hover:border-[#5b3b1e]'
                          }`}
                        >
                          {/* Top pushpin */}
                          <span
                            className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border border-black/40 shadow-sm"
                            style={{ backgroundColor: item.pinColorHex }}
                            aria-hidden="true"
                          />

                          {/* Photo print */}
                          <div className="aspect-[7/6] w-full bg-[#131715] border border-[#2c2218] overflow-hidden mb-1.5">
                            {item.dataUrl ? (
                              <img
                                src={item.dataUrl}
                                alt={item.caption}
                                className="w-full h-full object-cover [image-rendering:pixelated]"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-[#9c8e73]">
                                {item.badge}
                              </div>
                            )}
                          </div>

                          {/* Handwritten Memo Line */}
                          <div className="flex items-start gap-1.5 min-h-[2.2rem]">
                            <span
                              className="inline-block w-2 h-2 mt-1.5 shrink-0"
                              style={{ backgroundColor: item.accentHex }}
                              aria-hidden="true"
                            />
                            <p
                              className={`font-polaroid-hand text-base leading-tight line-clamp-2 ${
                                item.customMemo ? 'text-[#1b2b4c]' : 'text-[#24170c]'
                              }`}
                            >
                              {item.caption}
                            </p>
                          </div>

                          {/* Date Stamp Line */}
                          <div className="mt-0.5 text-right text-[10px] font-mono font-bold tracking-tight text-[#8b2f1c] truncate">
                            {item.dateStamp || item.defaultDateStamp || item.badge}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right: Focused Polaroid Preview + Handwritten Memo & Date Stamp Editor */}
              {selectedItem && (
                <div className="lg:col-span-5 flex flex-col gap-3 min-h-0 overflow-y-auto bg-[#f4e8cd] border-2 border-[#6e502f] shadow-[5px_7px_0_rgba(28,15,6,0.45)] p-3.5">
                  <div className="flex items-center justify-between gap-2 border-b border-[#c8b288] pb-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#6a4828]">
                        {selectedItem.categoryLabel} · {selectedItem.badge}
                      </div>
                      <div className="text-xs font-semibold text-[#3a2312] truncate">
                        {selectedItem.defaultCaption}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStep(-1)}
                        disabled={navPool.length <= 1}
                        className="min-h-[40px] px-2.5 bg-[#e5d2ab] hover:bg-[#d8be8f] disabled:opacity-45 border border-[#735432] text-xs font-bold cursor-pointer"
                        aria-label={en ? 'Previous Polaroid' : 'Polaroid Anterior'}
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStep(1)}
                        disabled={navPool.length <= 1}
                        className="min-h-[40px] px-2.5 bg-[#e5d2ab] hover:bg-[#d8be8f] disabled:opacity-45 border border-[#735432] text-xs font-bold cursor-pointer"
                        aria-label={en ? 'Next Polaroid' : 'Próxima Polaroid'}
                      >
                        →
                      </button>
                    </div>
                  </div>

                  {/* Large Live Polaroid Preview Card */}
                  <div className="mx-auto w-full max-w-[260px] bg-[#fbf6ea] border-2 border-[#9d8968] p-2.5 pb-3 shadow-[4px_6px_0_rgba(32,18,8,0.28)] -rotate-[0.7deg]">
                    <div className="aspect-[7/6] w-full bg-[#121614] border-2 border-[#2a2016] overflow-hidden mb-2">
                      {selectedItem.dataUrl ? (
                        <img
                          src={selectedItem.dataUrl}
                          alt={previewMemo}
                          className="w-full h-full object-cover [image-rendering:pixelated]"
                        />
                      ) : null}
                    </div>
                    <div className="min-h-[2.6rem] flex items-start gap-2">
                      <span
                        className="inline-block w-2.5 h-2.5 mt-1.5 shrink-0"
                        style={{ backgroundColor: selectedItem.accentHex }}
                        aria-hidden="true"
                      />
                      <p
                        className={`font-polaroid-hand text-xl leading-[1.08] break-words ${
                          memoDraft.trim() ? 'text-[#1b2b4c]' : 'text-[#24170c]'
                        }`}
                      >
                        {previewMemo}
                      </p>
                    </div>
                    <div className="mt-1 text-right text-[11px] font-mono font-bold tracking-wider uppercase text-[#8b2f1c]">
                      {previewStamp}
                    </div>
                  </div>

                  {/* Editor Form */}
                  <form onSubmit={handleSave} className="flex flex-col gap-3">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-[#4f331b] mb-1">
                        <label htmlFor="polaroid-memo-input">
                          {en ? 'Handwritten Memo' : 'Nota Manuscrita'}
                        </label>
                        <span>
                          {memoDraft.length}/{POLAROID_MEMO_MAX_LENGTH}
                        </span>
                      </div>
                      <input
                        id="polaroid-memo-input"
                        type="text"
                        maxLength={POLAROID_MEMO_MAX_LENGTH}
                        value={memoDraft}
                        onChange={(e) => {
                          setMemoDraft(e.target.value);
                          setJustSaved(false);
                        }}
                        placeholder={selectedItem.defaultCaption}
                        className="w-full min-h-[42px] px-3 py-1.5 bg-[#fffaf0] border-2 border-[#7b5c3a] focus:border-[#b8322c] focus:outline-none font-polaroid-hand text-xl text-[#1b2b4c] placeholder:text-[#8b7a62]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-[#4f331b] mb-1">
                        <label htmlFor="polaroid-date-input">
                          {en ? 'Date Stamp' : 'Carimbo de Data'}
                        </label>
                        <span>
                          {dateDraft.length}/{POLAROID_DATE_STAMP_MAX_LENGTH}
                        </span>
                      </div>
                      <input
                        id="polaroid-date-input"
                        type="text"
                        maxLength={POLAROID_DATE_STAMP_MAX_LENGTH}
                        value={dateDraft}
                        onChange={(e) => {
                          setDateDraft(e.target.value);
                          setJustSaved(false);
                        }}
                        placeholder={selectedItem.defaultDateStamp || gameNowStamp}
                        className="w-full min-h-[40px] px-3 py-1.5 bg-[#fffaf0] border-2 border-[#7b5c3a] focus:border-[#b8322c] focus:outline-none font-mono text-sm font-bold text-[#8b2f1c] placeholder:text-[#b48f7e]"
                      />
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDateDraft(gameNowStamp);
                            setJustSaved(false);
                          }}
                          className="min-h-[34px] px-2 bg-[#e8d7b4] hover:bg-[#dcc392] border border-[#8d6e47] text-[11px] font-mono font-bold text-[#472c18] cursor-pointer"
                        >
                          {gameNowStamp}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDateDraft(realTodayStamp);
                            setJustSaved(false);
                          }}
                          className="min-h-[34px] px-2 bg-[#e8d7b4] hover:bg-[#dcc392] border border-[#8d6e47] text-[11px] font-mono font-bold text-[#472c18] cursor-pointer"
                        >
                          {realTodayStamp}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleReset}
                        className="min-h-[42px] px-3 bg-[#e5d2ab] hover:bg-[#d8be8f] border-2 border-[#735432] text-xs font-bold uppercase tracking-wide text-[#3d2312] cursor-pointer"
                      >
                        {en ? 'Reset Default' : 'Restaurar Padrão'}
                      </button>

                      <button
                        type="submit"
                        className="min-h-[42px] px-4 bg-[#3d6b4b] hover:bg-[#497f59] border-2 border-[#1f3b27] text-xs font-bold uppercase tracking-wider text-[#fff7e6] cursor-pointer"
                      >
                        {justSaved
                          ? en
                            ? 'Pinned & Saved!'
                            : 'Fixado no Mural!'
                          : en
                          ? 'Save to Board'
                          : 'Salvar no Mural'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
