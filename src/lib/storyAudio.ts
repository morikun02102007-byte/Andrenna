import type {
  StoryEffectKey,
  StoryMusicTrack,
  StoryParticleKey,
} from '../types/andrenna';

export const STORY_BACKDROPS = [
  {
    id: 'obsidian',
    label: 'Đen mực',
    gradient: 'linear-gradient(160deg, #111111 0%, #262626 55%, #0B0B0B 100%)',
  },
  {
    id: 'warm-paper',
    label: 'Giấy mộc',
    gradient: 'linear-gradient(160deg, #F5F2EB 0%, #E6DFD3 55%, #D8CFC0 100%)',
  },
  {
    id: 'morning-mist',
    label: 'Sương sớm',
    gradient: 'linear-gradient(160deg, #ECEEF1 0%, #CFD6DE 55%, #B8C2CD 100%)',
  },
  {
    id: 'midnight-rain',
    label: 'Mưa đêm',
    gradient: 'linear-gradient(160deg, #141923 0%, #1F2937 55%, #0F172A 100%)',
  },
  {
    id: 'dusk-amber',
    label: 'Chiều dịu',
    gradient: 'linear-gradient(160deg, #3D2C26 0%, #5C4438 55%, #241915 100%)',
  },
  {
    id: 'moss-quiet',
    label: 'Rêu tĩnh',
    gradient: 'linear-gradient(160deg, #1E2923 0%, #2F3F36 55%, #121A16 100%)',
  },
] as const;

export const STORY_EFFECTS: Array<{
  key: StoryEffectKey;
  label: string;
  filterCss: string;
  overlayClass: string;
}> = [
  { key: 'none', label: 'Gốc', filterCss: 'none', overlayClass: '' },
  {
    key: 'mono-film',
    label: 'Phim đơn sắc',
    filterCss: 'grayscale(100%) contrast(1.12) brightness(0.96)',
    overlayClass: 'bg-black/10',
  },
  {
    key: 'warm-dusk',
    label: 'Chiều ấm',
    filterCss: 'sepia(28%) saturate(1.1) contrast(1.04) brightness(0.95)',
    overlayClass: 'bg-amber-950/15',
  },
  {
    key: 'soft-mist',
    label: 'Sương mờ',
    filterCss: 'contrast(0.9) brightness(1.06) saturate(0.82)',
    overlayClass: 'bg-white/10',
  },
  {
    key: 'night-calm',
    label: 'Đêm tĩnh',
    filterCss: 'brightness(0.84) contrast(1.1) saturate(0.75)',
    overlayClass: 'bg-slate-950/25',
  },
  {
    key: 'high-contrast',
    label: 'Tương phản cao',
    filterCss: 'grayscale(100%) contrast(1.38) brightness(0.92)',
    overlayClass: 'bg-black/15',
  },
];

export const STORY_PARTICLES: Array<{
  key: StoryParticleKey;
  label: string;
}> = [
  { key: 'none', label: 'Tĩnh' },
  { key: 'film-grain', label: 'Hạt phim' },
  { key: 'soft-rain', label: 'Mưa nhẹ' },
  { key: 'warm-dust', label: 'Ánh sáng dịu' },
];

export const STORY_STICKER_EMOJIS = [
  '✦',
  '☾',
  '☕',
  '🎧',
  '🌧️',
  '🌿',
  '🕯️',
  '📖',
  '🐈',
  '✨',
  '🤍',
  '🎵',
] as const;

export const STORY_STICKER_STAMPS = [
  'Nhịp chậm',
  'Đang chill',
  'Cú đêm',
  'Yên tĩnh nhé',
  'Cần lắng nghe',
  'Tìm bạn collab',
  'Đi dạo không?',
  'Không vội đâu',
] as const;

export const STORY_MUSIC_TRACKS: StoryMusicTrack[] = [
  {
    id: 'rain-window',
    title: 'Mưa bên cửa sổ',
    artist: 'Ambient Studio',
    mood: 'Êm dịu · Tập trung',
    duration_label: '0:24 lặp nhẹ',
    notes: [261.63, 329.63, 392.0, 493.88],
    waveform: 'sine',
  },
  {
    id: 'afternoon-tea',
    title: 'Trà chiều tĩnh lặng',
    artist: 'Acoustic Minimal',
    mood: 'Ấm áp · Thư giãn',
    duration_label: '0:24 lặp nhẹ',
    notes: [293.66, 349.23, 440.0, 523.25],
    waveform: 'triangle',
  },
  {
    id: 'midnight-lamp',
    title: 'Đèn khuya phố vắng',
    artist: 'Lo-fi Nocturne',
    mood: 'Cú đêm · Suy ngẫm',
    duration_label: '0:24 lặp nhẹ',
    notes: [220.0, 261.63, 329.63, 392.0],
    waveform: 'sine',
  },
  {
    id: 'dawn-breath',
    title: 'Nhịp thở ban mai',
    artist: 'Soft Piano Pad',
    mood: 'Sáng sớm · Tươi mới',
    duration_label: '0:24 lặp nhẹ',
    notes: [329.63, 392.0, 493.88, 587.33],
    waveform: 'sine',
  },
  {
    id: 'paper-notes',
    title: 'Trang giấy mộc',
    artist: 'Quiet Cello Drone',
    mood: 'Đọc sách · Làm việc',
    duration_label: '0:24 lặp nhẹ',
    notes: [196.0, 246.94, 293.66, 392.0],
    waveform: 'triangle',
  },
  {
    id: 'calm-waves',
    title: 'Sóng đêm nhẹ',
    artist: 'Deep Calm Pad',
    mood: 'Ngủ ngon · Thả lỏng',
    duration_label: '0:24 lặp nhẹ',
    notes: [174.61, 220.0, 261.63, 349.23],
    waveform: 'sine',
  },
];

// --- Lightweight Web Audio & Custom Audio Player ---

let activeAudioCtx: AudioContext | null = null;
let activeIntervalId: number | null = null;
let activeCustomAudio: HTMLAudioElement | null = null;

export function stopStoryAudio(): void {
  if (activeIntervalId !== null) {
    window.clearInterval(activeIntervalId);
    activeIntervalId = null;
  }
  if (activeAudioCtx) {
    activeAudioCtx.close().catch(() => {});
    activeAudioCtx = null;
  }
  if (activeCustomAudio) {
    activeCustomAudio.pause();
    activeCustomAudio.currentTime = 0;
    activeCustomAudio = null;
  }
}

export function playStoryTrack(
  track: StoryMusicTrack | null,
  customAudioUrl?: string
): void {
  stopStoryAudio();

  if (customAudioUrl) {
    try {
      const audio = new Audio(customAudioUrl);
      audio.loop = true;
      audio.volume = 0.45;
      audio.play().catch(() => {});
      activeCustomAudio = audio;
      return;
    } catch {
      // Fallback silently if browser blocks autoplay
    }
  }

  if (!track) return;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    activeAudioCtx = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.08;
    masterGain.connect(ctx.destination);

    let step = 0;
    const playChordNote = () => {
      if (!activeAudioCtx || activeAudioCtx.state === 'closed') return;
      const now = ctx.currentTime;
      const freq = track.notes[step % track.notes.length];
      const fifth = freq * 1.5;

      [freq, fifth].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.waveform;
        osc.frequency.setValueAtTime(f, now);

        const peak = idx === 0 ? 0.55 : 0.25;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.55);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

        osc.connect(gain);
        gain.connect(masterGain);

        osc.start(now);
        osc.stop(now + 2.6);
      });

      step += 1;
    };

    playChordNote();
    activeIntervalId = window.setInterval(playChordNote, 1900);
  } catch {
    // Audio playback unavailable
  }
}

export function getEffectMeta(key?: StoryEffectKey) {
  return STORY_EFFECTS.find((e) => e.key === key) || STORY_EFFECTS[0];
}
