export type VideoPostKind = 'journal' | 'frame';

export type IntentTagId =
  | 'companion'
  | 'calm'
  | 'creative'
  | 'daily'
  | 'community'
  | 'music';

export interface IntentTagOption {
  id: IntentTagId;
  label: string;
  shortLabel: string;
  description: string;
}

export const INTENT_TAGS: IntentTagOption[] = [
  {
    id: 'companion',
    label: 'Tìm người đồng hành',
    shortLabel: 'Đồng hành',
    description: 'Cùng học, làm việc im lặng, đi dạo hoặc chia sẻ nhịp sống nhẹ nhàng',
  },
  {
    id: 'calm',
    label: 'Cần sự yên tĩnh / chữa lành',
    shortLabel: 'Yên tĩnh',
    description: 'Khoảnh khắc chậm rãi, thở sâu, hồi phục năng lượng và bình yên',
  },
  {
    id: 'creative',
    label: 'Tìm cảm hứng sáng tạo',
    shortLabel: 'Sáng tạo',
    description: 'Góc nhìn thị giác, viết lách, thiết kế tối giản và thử nghiệm mới',
  },
  {
    id: 'daily',
    label: 'Nhu cầu đời sống hằng ngày',
    shortLabel: 'Đời sống',
    description: 'Cà phê sáng, dọn góc làm việc, nấu ăn và thói quen thường nhật',
  },
  {
    id: 'community',
    label: 'Kết nối cộng đồng / collab',
    shortLabel: 'Cộng đồng',
    description: 'Tìm bạn đồng điệu cho dự án nhỏ, workshop và hoạt động chung',
  },
  {
    id: 'music',
    label: 'Góc nhìn âm nhạc & thẩm mỹ',
    shortLabel: 'Âm nhạc',
    description: 'Giai điệu dịu nhẹ, không gian ánh sáng và cảm quan nghệ thuật',
  },
];

export const INTENT_TAG_MAP: Record<IntentTagId, IntentTagOption> = INTENT_TAGS.reduce(
  (acc, tag) => {
    acc[tag.id] = tag;
    return acc;
  },
  {} as Record<IntentTagId, IntentTagOption>
);

export interface VideoPost {
  id: string;
  kind: VideoPostKind;
  title: string;
  description: string;
  videoUrl: string;
  blobKey?: string;
  posterColor: string;
  posterUrl?: string;
  intents: IntentTagId[];
  customIntentNote?: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  createdAt: string;
  durationLabel: string;
  isUserOwned: boolean;
  likesCount: number;
  commentsCount?: number;
  likedByMe: boolean;
  savedByMe: boolean;
}

const STORAGE_KEY = 'andrenna_video_feed_v1';
const DB_NAME = 'andrenna_video_blobs_v1';
const STORE_NAME = 'videos';

const memoryBlobUrlCache = new Map<string, string>();
const memoryRawBlobCache = new Map<string, Blob>();

function createDefaultSeedPosts(): VideoPost[] {
  const now = Date.now();
  return [
    {
      id: 'seed-journal-1',
      kind: 'journal',
      title: 'Buổi chiều yên tĩnh bên cửa sổ và tách trà ấm',
      description:
        'Dành bảy giây chậm lại để thở sâu sau một ngày dài nhiều tiếng ồn. Nếu bạn cũng đang cần một góc lặng để hồi phục năng lượng, đoạn nhật ký nhỏ này dành cho bạn.',
      videoUrl: '/samples/journal-quiet.mp4',
      posterColor: '#FAF8F0',
      intents: ['calm', 'daily'],
      authorId: 'seed-minhha',
      authorName: 'Minh Hà',
      authorHandle: 'minhha_calm',
      createdAt: new Date(now - 1000 * 60 * 45).toISOString(),
      durationLabel: '0:07',
      isUserOwned: false,
      likesCount: 14,
      likedByMe: false,
      savedByMe: false,
    },
    {
      id: 'seed-journal-2',
      kind: 'journal',
      title: 'Bản phác thảo ánh sáng & nhịp chuyển động tối giản',
      description:
        'Thử nghiệm bố cục đen – trắng – vàng nắng cho dự án thị giác cuối tuần. Mình đang tìm thêm bạn thích thiết kế tối giản để cùng trao đổi ý tưởng nhẹ nhàng.',
      videoUrl: '/samples/journal-creative.mp4',
      posterColor: '#141414',
      intents: ['creative', 'community'],
      authorId: 'seed-khanhan',
      authorName: 'Khánh An',
      authorHandle: 'khanhan_studio',
      createdAt: new Date(now - 1000 * 60 * 140).toISOString(),
      durationLabel: '0:08',
      isUserOwned: false,
      likesCount: 19,
      likedByMe: false,
      savedByMe: true,
    },
    {
      id: 'seed-journal-3',
      kind: 'journal',
      title: 'Sắp xếp lại góc bàn làm việc buổi sáng sớm',
      description:
        'Chỉ giữ lại sổ tay, ly nước và ánh nắng đầu ngày. Một thói quen nhỏ giúp đầu óc nhẹ hơn trước khi bắt đầu công việc và tìm bạn cùng học im lặng.',
      videoUrl: '/samples/journal-daily.mp4',
      posterColor: '#F5F5F4',
      intents: ['daily', 'companion'],
      authorId: 'seed-tuananh',
      authorName: 'Tuấn Anh',
      authorHandle: 'tuananh_slow',
      createdAt: new Date(now - 1000 * 60 * 310).toISOString(),
      durationLabel: '0:07',
      isUserOwned: false,
      likesCount: 11,
      likedByMe: false,
      savedByMe: false,
    },
    {
      id: 'seed-journal-4',
      kind: 'journal',
      title: 'Ghi chú âm thanh cuối ngày & sắc vàng ấm',
      description:
        'Một đoạn nhịp chậm cho những buổi tối đọc sách hoặc viết nhật ký riêng tư. Không vội vã, không thông báo làm phiền.',
      videoUrl: '/samples/journal-creative.mp4',
      posterColor: '#141414',
      intents: ['music', 'calm'],
      authorId: 'seed-linhchi',
      authorName: 'Linh Chi',
      authorHandle: 'linhchi_notes',
      createdAt: new Date(now - 1000 * 60 * 520).toISOString(),
      durationLabel: '0:08',
      isUserOwned: false,
      likesCount: 22,
      likedByMe: false,
      savedByMe: false,
    },
    {
      id: 'seed-frame-1',
      kind: 'frame',
      title: 'Cùng ngồi học im lặng 45 phút tối nay',
      description:
        'Khung hình ngắn cho ai đang muốn mở bàn làm việc và có một sự hiện diện dịu nhẹ bên cạnh.',
      videoUrl: '/samples/frame-companion.mp4',
      posterColor: '#111111',
      intents: ['companion', 'calm'],
      authorId: 'seed-giabao',
      authorName: 'Gia Bảo',
      authorHandle: 'giabao_study',
      createdAt: new Date(now - 1000 * 60 * 30).toISOString(),
      durationLabel: '0:06',
      isUserOwned: false,
      likesCount: 16,
      likedByMe: false,
      savedByMe: false,
    },
    {
      id: 'seed-frame-2',
      kind: 'frame',
      title: 'Nhịp điệu tối giản cho buổi sáng không vội',
      description:
        'Ba dải chuyển động nhẹ tượng trưng cho âm thanh và khoảng thở giữa ngày làm việc.',
      videoUrl: '/samples/frame-music.mp4',
      posterColor: '#FFFDF2',
      intents: ['music', 'creative'],
      authorId: 'seed-vynguyen',
      authorName: 'Vy Nguyễn',
      authorHandle: 'vy_sound',
      createdAt: new Date(now - 1000 * 60 * 95).toISOString(),
      durationLabel: '0:07',
      isUserOwned: false,
      likesCount: 24,
      likedByMe: false,
      savedByMe: false,
    },
    {
      id: 'seed-frame-3',
      kind: 'frame',
      title: 'Tìm bạn collab mini zine giấy & ảnh film',
      description:
        'Mình đang gom vài góc nhìn đời sống bình dị để làm tập ảnh chung cuối tháng. Nhắn nhẹ nếu bạn cùng tần số nhé.',
      videoUrl: '/samples/frame-community.mp4',
      posterColor: '#1A1A1A',
      intents: ['community', 'creative'],
      authorId: 'seed-namphuong',
      authorName: 'Nam Phương',
      authorHandle: 'namphuong_zine',
      createdAt: new Date(now - 1000 * 60 * 210).toISOString(),
      durationLabel: '0:06',
      isUserOwned: false,
      likesCount: 13,
      likedByMe: false,
      savedByMe: false,
    },
    {
      id: 'seed-frame-4',
      kind: 'frame',
      title: 'Năm phút dọn gọn góc bếp sau bữa tối',
      description:
        'Những việc nhỏ trong ngày giúp tâm trí dịu xuống tự nhiên trước giờ nghỉ ngơi.',
      videoUrl: '/samples/frame-music.mp4',
      posterColor: '#FFFDF2',
      intents: ['daily', 'calm'],
      authorId: 'seed-thaoan',
      authorName: 'Thảo An',
      authorHandle: 'thaoan_home',
      createdAt: new Date(now - 1000 * 60 * 410).toISOString(),
      durationLabel: '0:07',
      isUserOwned: false,
      likesCount: 9,
      likedByMe: false,
      savedByMe: false,
    },
  ];
}

function openVideoDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveVideoBlob(blobKey: string, blob: Blob): Promise<string> {
  memoryRawBlobCache.set(blobKey, blob);
  const objectUrl = URL.createObjectURL(blob);
  memoryBlobUrlCache.set(blobKey, objectUrl);

  const db = await openVideoDatabase();
  if (!db) return objectUrl;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, blobKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });

  return objectUrl;
}

export async function resolveVideoBlobUrl(blobKey: string): Promise<string | null> {
  const cached = memoryBlobUrlCache.get(blobKey);
  if (cached) return cached;

  const rawCached = memoryRawBlobCache.get(blobKey);
  if (rawCached) {
    const url = URL.createObjectURL(rawCached);
    memoryBlobUrlCache.set(blobKey, url);
    return url;
  }

  const db = await openVideoDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(blobKey);
      req.onsuccess = () => {
        const result = req.result;
        if (result instanceof Blob) {
          const url = URL.createObjectURL(result);
          memoryBlobUrlCache.set(blobKey, url);
          resolve(url);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteVideoBlob(blobKey: string): Promise<void> {
  const cached = memoryBlobUrlCache.get(blobKey);
  if (cached) {
    try {
      URL.revokeObjectURL(cached);
    } catch {
      // ignore revoke errors
    }
    memoryBlobUrlCache.delete(blobKey);
  }
  memoryRawBlobCache.delete(blobKey);

  const db = await openVideoDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(blobKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function loadVideoFeedPosts(): VideoPost[] {
  if (typeof window === 'undefined') return createDefaultSeedPosts();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createDefaultSeedPosts();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = createDefaultSeedPosts();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed as VideoPost[];
  } catch {
    return createDefaultSeedPosts();
  }
}

export function saveVideoFeedPosts(posts: VideoPost[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function filterVideoPosts(
  posts: VideoPost[],
  options: {
    kind: VideoPostKind;
    selectedIntents: IntentTagId[];
    searchQuery: string;
    onlySaved?: boolean;
  }
): VideoPost[] {
  const q = options.searchQuery.trim().toLowerCase();
  return posts.filter((post) => {
    if (post.kind !== options.kind) return false;
    if (options.onlySaved && !post.savedByMe) return false;
    if (options.selectedIntents.length > 0) {
      const hasMatch = options.selectedIntents.some((intentId) =>
        post.intents.includes(intentId)
      );
      if (!hasMatch) return false;
    }
    if (q) {
      const intentLabels = post.intents
        .map((id) => `${INTENT_TAG_MAP[id]?.label || ''} ${INTENT_TAG_MAP[id]?.shortLabel || ''}`)
        .join(' ');
      const haystack = [
        post.title,
        post.description,
        post.customIntentNote || '',
        post.authorName,
        post.authorHandle,
        intentLabels,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function formatRelativeTimeVi(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return `${days} ngày trước`;
}

export interface SampleVideoPreset {
  id: string;
  name: string;
  tagline: string;
  kind: VideoPostKind;
  videoUrl: string;
  durationLabel: string;
  defaultIntents: IntentTagId[];
  customNote: string;
  posterColor: string;
}

export const SAMPLE_VIDEO_PRESETS: SampleVideoPreset[] = [
  {
    id: 'sample-quiet',
    name: 'Buổi chiều yên tĩnh',
    tagline: 'Ánh nắng êm đềm bên tách trà',
    kind: 'journal',
    videoUrl: '/samples/journal-quiet.mp4',
    durationLabel: '0:07',
    defaultIntents: ['calm', 'daily'],
    customNote: 'Góc lặng chiều nay để thở sâu và hồi phục năng lượng.',
    posterColor: '#FAF8F0',
  },
  {
    id: 'sample-creative',
    name: 'Bản phác thảo thị giác',
    tagline: 'Chuyển động & bố cục tối giản',
    kind: 'journal',
    videoUrl: '/samples/journal-creative.mp4',
    durationLabel: '0:08',
    defaultIntents: ['creative', 'community'],
    customNote: 'Thử nghiệm bố cục đen – trắng – vàng cho dự án mới.',
    posterColor: '#141414',
  },
  {
    id: 'sample-daily',
    name: 'Dọn bàn làm việc',
    tagline: 'Gọn gàng đầu ngày mới',
    kind: 'journal',
    videoUrl: '/samples/journal-daily.mp4',
    durationLabel: '0:07',
    defaultIntents: ['daily', 'companion'],
    customNote: 'Chỉ giữ lại những gì cần thiết cho tâm trí thanh thản.',
    posterColor: '#F5F5F4',
  },
  {
    id: 'sample-frame-companion',
    name: 'Cùng học im lặng',
    tagline: 'Khung hình ngắn đồng hành',
    kind: 'frame',
    videoUrl: '/samples/frame-companion.mp4',
    durationLabel: '0:06',
    defaultIntents: ['companion', 'calm'],
    customNote: 'Cùng mở bàn làm việc và hiện diện dịu nhẹ bên nhau.',
    posterColor: '#111111',
  },
  {
    id: 'sample-frame-music',
    name: 'Nhịp điệu tối giản',
    tagline: 'Khoảng thở giữa ngày dài',
    kind: 'frame',
    videoUrl: '/samples/frame-music.mp4',
    durationLabel: '0:07',
    defaultIntents: ['music', 'creative'],
    customNote: 'Giai điệu dịu nhẹ cho những lúc cần tập trung.',
    posterColor: '#FFFDF2',
  },
  {
    id: 'sample-frame-community',
    name: 'Góc nhìn zine ảnh',
    tagline: 'Tìm bạn cùng tần số nghệ thuật',
    kind: 'frame',
    videoUrl: '/samples/frame-community.mp4',
    durationLabel: '0:06',
    defaultIntents: ['community', 'creative'],
    customNote: 'Góp nhặt những điều giản dị quanh ta thành tập ảnh chung.',
    posterColor: '#1A1A1A',
  },
];

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const clean = url.trim();
  const match = clean.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/
  );
  return match ? match[1] : null;
}

export async function extractVideoThumbnail(
  fileOrUrl: File | Blob | string
): Promise<{ posterUrl?: string; durationSeconds?: number }> {
  if (typeof window === 'undefined') return {};

  return new Promise((resolve) => {
    try {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';

      let tempUrl = '';
      if (typeof fileOrUrl === 'string') {
        tempUrl = fileOrUrl;
      } else {
        tempUrl = URL.createObjectURL(fileOrUrl);
      }
      video.src = tempUrl;

      const cleanUp = () => {
        if (typeof fileOrUrl !== 'string' && tempUrl) {
          try {
            URL.revokeObjectURL(tempUrl);
          } catch {
            // ignore
          }
        }
      };

      const timer = setTimeout(() => {
        cleanUp();
        resolve({});
      }, 4500);

      video.onloadedmetadata = () => {
        const dur = video.duration || 0;
        const seekTime = Math.min(1.0, Math.max(0.1, dur / 3));
        video.currentTime = seekTime;
      };

      video.onseeked = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          const width = video.videoWidth || 640;
          const height = video.videoHeight || 360;
          const maxDim = 640;
          const scale = Math.min(1, maxDim / Math.max(width, height));
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const posterUrl = canvas.toDataURL('image/jpeg', 0.82);
            cleanUp();
            resolve({ posterUrl, durationSeconds: video.duration });
            return;
          }
        } catch {
          // ignore canvas cross-origin or codec restrictions
        }
        cleanUp();
        resolve({ durationSeconds: video.duration });
      };

      video.onerror = () => {
        clearTimeout(timer);
        cleanUp();
        resolve({});
      };
    } catch {
      resolve({});
    }
  });
}

export interface FrameComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  content: string;
  createdAt: string;
}

const COMMENTS_STORAGE_KEY = 'andrenna_frame_comments_v1';

export function loadPostComments(postId: string): FrameComment[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${COMMENTS_STORAGE_KEY}_${postId}`);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function savePostComment(
  postId: string,
  author: { id: string; name: string; handle: string },
  content: string
): FrameComment {
  const newComment: FrameComment = {
    id: `comm-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    postId,
    authorId: author.id,
    authorName: author.name,
    authorHandle: author.handle,
    content: content.trim(),
    createdAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      const current = loadPostComments(postId);
      const next = [newComment, ...current];
      window.localStorage.setItem(
        `${COMMENTS_STORAGE_KEY}_${postId}`,
        JSON.stringify(next)
      );
    } catch {
      // ignore
    }
  }

  return newComment;
}


