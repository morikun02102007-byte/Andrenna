import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { extractYouTubeId, resolveVideoBlobUrl } from '../lib/videoFeedStore';

interface VideoPlayerBoxProps {
  videoUrl: string;
  blobKey?: string;
  posterColor?: string;
  posterUrl?: string;
  title: string;
  variant: 'journal' | 'frame';
  compactControls?: boolean;
  mutedByDefault?: boolean;
  className?: string;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const VideoPlayerBox: React.FC<VideoPlayerBoxProps> = ({
  videoUrl,
  blobKey,
  posterColor = '#141414',
  posterUrl,
  title,
  variant,
  compactControls = false,
  mutedByDefault = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [resolvedSrc, setResolvedSrc] = useState<string>(() => {
    // If it's a blobKey, wait for resolution to avoid feeding expired blob URLs
    if (blobKey) return '';
    return videoUrl || '';
  });
  const [isResolvingBlob, setIsResolvingBlob] = useState<boolean>(Boolean(blobKey));
  const [loadFailed, setLoadFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(mutedByDefault);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Check if it's a YouTube URL
  const ytId = extractYouTubeId(videoUrl || resolvedSrc);

  useEffect(() => {
    let active = true;
    setLoadFailed(false);

    if (blobKey) {
      setIsResolvingBlob(true);
      resolveVideoBlobUrl(blobKey)
        .then((blobUrl) => {
          if (!active) return;
          setIsResolvingBlob(false);
          if (blobUrl) {
            setResolvedSrc(blobUrl);
          } else if (videoUrl && !videoUrl.startsWith('blob:')) {
            setResolvedSrc(videoUrl);
          } else {
            setLoadFailed(true);
          }
        })
        .catch(() => {
          if (!active) return;
          setIsResolvingBlob(false);
          setLoadFailed(true);
        });
    } else {
      setIsResolvingBlob(false);
      setResolvedSrc(videoUrl || '');
    }

    return () => {
      active = false;
    };
  }, [videoUrl, blobKey]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 2500);
    }
  };

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {
        // Handled silently
      });
    } else {
      el.pause();
    }
  };

  const toggleMute = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const toggleFullscreen = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const el = videoRef.current;
    const bar = e.currentTarget;
    if (!el || !bar) return;
    const rect = bar.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    el.currentTime = pos * (el.duration || 0);
  };

  const handleRetry = () => {
    setLoadFailed(false);
    if (blobKey) {
      setIsResolvingBlob(true);
      resolveVideoBlobUrl(blobKey).then((url) => {
        setIsResolvingBlob(false);
        if (url) setResolvedSrc(url);
        else setLoadFailed(true);
      });
    } else {
      setResolvedSrc(videoUrl);
    }
  };

  const aspectClass =
    variant === 'frame'
      ? 'aspect-[9/13] max-h-[460px]'
      : 'aspect-video';

  // YOUTUBE EMBED PLAYER
  if (ytId) {
    return (
      <div
        className={`relative w-full ${aspectClass} rounded-2xl overflow-hidden bg-black select-none ${className}`}
      >
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full border-0"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        if (isPlaying) setShowControls(false);
      }}
      className={`relative w-full ${aspectClass} rounded-2xl overflow-hidden bg-[#111111] select-none group ${className}`}
      style={{ backgroundColor: posterColor }}
    >
      {/* Loading Blob placeholder */}
      {isResolvingBlob ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#141414] text-neutral-400 space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#FACC15] border-t-transparent animate-spin" />
          <div className="text-xs font-medium">Đang mở video...</div>
        </div>
      ) : loadFailed || !resolvedSrc ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#141414] text-white space-y-2.5">
          <AlertCircle className="w-6 h-6 text-[#FACC15]" />
          <div className="text-sm font-medium">Không thể phát trực tiếp liên kết video này</div>
          <p className="text-xs text-neutral-400 max-w-xs leading-relaxed">
            Video có thể không đúng định dạng trình duyệt (.mp4 / .webm) hoặc liên kết đã hết hạn.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="min-h-[34px] px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer text-[#F5F5F5] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Thử tải lại</span>
          </button>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            src={resolvedSrc}
            poster={posterUrl}
            playsInline
            loop={variant === 'frame'}
            muted={isMuted}
            preload="metadata"
            aria-label={title}
            onClick={togglePlay}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={() => {
              if (videoRef.current) {
                setCurrentTime(videoRef.current.currentTime);
              }
            }}
            onLoadedMetadata={() => {
              if (videoRef.current) {
                setDuration(videoRef.current.duration || 0);
              }
            }}
            onError={() => {
              // Don't fail if resolving blob
              if (!isResolvingBlob) {
                setLoadFailed(true);
              }
            }}
            className="w-full h-full object-cover cursor-pointer"
          />

          {/* Subtly darkened bottom gradient for controls readability */}
          <div
            className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 transition-opacity duration-300 ${
              showControls || !isPlaying ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Large Center Play / Pause Indicator */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Tạm dừng video' : 'Phát video'}
            className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 cursor-pointer ${
              isPlaying
                ? showControls
                  ? 'opacity-80 hover:opacity-100'
                  : 'opacity-0 pointer-events-none'
                : 'opacity-100'
            }`}
          >
            <span className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-white/90 hover:bg-white text-[#111111] flex items-center justify-center shadow-xl transition-transform hover:scale-105 active:scale-95">
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-[#111111]" />
              ) : (
                <Play className="w-6 h-6 ml-0.5 fill-[#111111]" />
              )}
            </span>
          </button>

          {/* Top Quick Badges */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
            {variant === 'frame' ? (
              <span className="rounded-full bg-black/60 backdrop-blur-xs px-2.5 py-1 text-[10px] font-semibold text-[#FACC15] tracking-wider uppercase">
                Frame · Lặp lại
              </span>
            ) : (
              <span className="rounded-full bg-black/50 backdrop-blur-xs px-2.5 py-1 text-[10px] font-medium text-white/90">
                Journal
              </span>
            )}

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="pointer-events-auto w-8 h-8 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Bottom Interactive Control Bar */}
          <div
            className={`absolute bottom-0 left-0 right-0 p-3 sm:p-4 space-y-2 transition-opacity duration-300 ${
              showControls || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Scrubber Progress Bar */}
            <div
              onClick={handleSeek}
              className="relative w-full h-2.5 py-1 group/bar cursor-pointer flex items-center"
            >
              <div className="w-full h-1 bg-white/30 rounded-full overflow-hidden group-hover/bar:h-1.5 transition-all">
                <div
                  className="h-full bg-[#FACC15] transition-all"
                  style={{
                    width: duration > 0 ? `${(currentTime / duration) * 100}%` : '0%',
                  }}
                />
              </div>
            </div>

            {/* Bottom Row Controls */}
            <div className="flex items-center justify-between text-white text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
                  className="p-1 hover:text-[#FACC15] transition-colors cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Bật âm' : 'Tắt âm'}
                  className="p-1 hover:text-[#FACC15] transition-colors cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>

                <span className="text-[11px] font-mono text-white/80 select-none tabular-nums">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
                  className="p-1 hover:text-[#FACC15] transition-colors cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize className="w-4 h-4" />
                  ) : (
                    <Maximize className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
