import React, { useRef, useState } from 'react';
import { Music, Volume2, VolumeX } from 'lucide-react';
import type {
  StoryEffectKey,
  StoryParticleKey,
  StoryPayload,
  StoryStickerItem,
  StoryTextLayer,
} from '../types/andrenna';
import { getEffectMeta, STORY_BACKDROPS } from '../lib/storyAudio';

interface StoryCanvasPreviewProps {
  story: StoryPayload;
  symbol?: string;
  caption?: string;
  editable?: boolean;
  selectedLayerId?: string | null;
  onSelectLayer?: (id: string | null) => void;
  onMoveTextLayer?: (id: string, x: number, y: number) => void;
  onMoveSticker?: (id: string, x: number, y: number) => void;
  musicPlaying?: boolean;
  onToggleMusic?: () => void;
  compact?: boolean;
}

function getTextClasses(layer: StoryTextLayer): string {
  const sizeClass =
    layer.size === 'sm'
      ? 'text-sm'
      : layer.size === 'lg'
        ? 'text-2xl leading-tight'
        : 'text-lg leading-snug';

  const fontClass =
    layer.style === 'serif'
      ? 'font-serif italic'
      : layer.style === 'mono'
        ? 'font-mono tracking-tight'
        : 'font-display font-semibold';

  const boxClass =
    layer.style === 'highlight'
      ? 'px-3.5 py-1.5 rounded-xl bg-black/65 backdrop-blur-sm'
      : 'drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]';

  return `${sizeClass} ${fontClass} ${boxClass}`;
}

export const StoryCanvasPreview: React.FC<StoryCanvasPreviewProps> = ({
  story,
  symbol,
  caption,
  editable = false,
  selectedLayerId,
  onSelectLayer,
  onMoveTextLayer,
  onMoveSticker,
  musicPlaying = false,
  onToggleMusic,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<{
    type: 'text' | 'sticker';
    id: string;
  } | null>(null);

  const effectMeta = getEffectMeta(story.effect as StoryEffectKey | undefined);
  const particle: StoryParticleKey = story.particle || 'none';
  const backdrop =
    story.background_gradient || STORY_BACKDROPS[0].gradient;

  const updatePointerPos = (clientX: number, clientY: number) => {
    if (!dragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(90, Math.max(10, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(88, Math.max(12, ((clientY - rect.top) / rect.height) * 100));

    if (dragging.type === 'text' && onMoveTextLayer) {
      onMoveTextLayer(dragging.id, Math.round(x), Math.round(y));
    } else if (dragging.type === 'sticker' && onMoveSticker) {
      onMoveSticker(dragging.id, Math.round(x), Math.round(y));
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={(e) => {
        if (editable && e.target === e.currentTarget) {
          onSelectLayer?.(null);
        }
      }}
      onPointerMove={(e) => {
        if (editable && dragging) {
          updatePointerPos(e.clientX, e.clientY);
        }
      }}
      onPointerUp={() => setDragging(null)}
      onPointerCancel={() => setDragging(null)}
      className={`relative w-full aspect-[9/16] overflow-hidden select-none touch-none ${
        compact ? 'rounded-2xl' : 'rounded-3xl'
      }`}
      style={{ background: backdrop }}
    >
      {/* Background Image or Backdrop with Filter */}
      {story.background_image ? (
        <img
          src={story.background_image}
          alt={caption || 'Ảnh nền Signal'}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          style={{ filter: effectMeta.filterCss }}
        />
      ) : (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: backdrop,
            filter: effectMeta.filterCss,
          }}
        />
      )}

      {/* Subtle Filter Tint Overlay */}
      {effectMeta.overlayClass && (
        <div
          className={`absolute inset-0 pointer-events-none ${effectMeta.overlayClass}`}
        />
      )}

      {/* Atmospheric Particle Overlays */}
      {particle === 'film-grain' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-25 mix-blend-overlay"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.4) 1px, transparent 0)',
            backgroundSize: '18px 18px',
            backgroundPosition: '0 0, 9px 9px',
          }}
        />
      )}

      {particle === 'soft-rain' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            backgroundImage:
              'repeating-linear-gradient(108deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 22px)',
          }}
        />
      )}

      {particle === 'warm-dust' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 22% 24%, rgba(255,235,205,0.26) 0%, transparent 38%), radial-gradient(circle at 78% 72%, rgba(255,228,196,0.2) 0%, transparent 42%)',
          }}
        />
      )}

      {/* Top/Bottom Contrast Scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/35 via-transparent to-black/65"
      />

      {/* Top Music Pill Badge */}
      {story.music_title && !compact && (
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMusic?.();
            }}
            className="max-w-full rounded-full bg-black/55 hover:bg-black/70 backdrop-blur-md text-white px-3.5 py-1.5 text-xs inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Music className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {story.music_title}
              {story.music_artist ? ` · ${story.music_artist}` : ''}
            </span>
            {musicPlaying ? (
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 shrink-0 opacity-75" />
            )}
          </button>
        </div>
      )}

      {/* Text Layers */}
      {(story.text_layers || []).map((layer) => {
        const isSelected = editable && selectedLayerId === layer.id;
        return (
          <div
            key={layer.id}
            onPointerDown={(e) => {
              if (!editable) return;
              e.stopPropagation();
              onSelectLayer?.(layer.id);
              setDragging({ type: 'text', id: layer.id });
            }}
            style={{
              left: `${layer.x}%`,
              top: `${layer.y}%`,
              color: layer.color,
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute max-w-[82%] text-center whitespace-pre-wrap break-words z-20 ${
              editable ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
            } ${
              isSelected
                ? 'ring-2 ring-white/90 ring-offset-2 ring-offset-black/25 rounded-xl px-2 py-1'
                : ''
            } ${getTextClasses(layer)}`}
          >
            {layer.text}
          </div>
        );
      })}

      {/* Sticker Layers */}
      {(story.stickers || []).map((st: StoryStickerItem) => {
        const isSelected = editable && selectedLayerId === st.id;
        return (
          <div
            key={st.id}
            onPointerDown={(e) => {
              if (!editable) return;
              e.stopPropagation();
              onSelectLayer?.(st.id);
              setDragging({ type: 'sticker', id: st.id });
            }}
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              transform: `translate(-50%, -50%) scale(${st.scale}) rotate(${st.rotation}deg)`,
            }}
            className={`absolute z-20 ${
              editable ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
            } ${
              isSelected
                ? 'ring-2 ring-white/90 rounded-2xl p-1'
                : ''
            }`}
          >
            {st.kind === 'emoji' ? (
              <span className="text-3xl sm:text-4xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
                {st.content}
              </span>
            ) : (
              <span className="inline-block rounded-full bg-white/90 text-[#111111] px-3.5 py-1 text-xs font-semibold shadow-sm whitespace-nowrap">
                {st.content}
              </span>
            )}
          </div>
        );
      })}

      {/* Bottom Signal Caption & Symbol Overlay */}
      {(caption || symbol) && (
        <div
          className={`absolute left-4 right-4 bottom-4 z-10 pointer-events-none ${
            compact ? 'space-y-1' : 'space-y-1.5'
          }`}
        >
          {symbol && !compact && (
            <div className="text-base text-white/90">{symbol}</div>
          )}
          {caption && (
            <p
              className={`text-white/95 leading-relaxed drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)] ${
                compact ? 'text-xs line-clamp-3' : 'text-sm'
              }`}
            >
              {caption}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
