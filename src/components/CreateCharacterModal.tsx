import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Coffee,
  Crown,
  Eye,
  Flame,
  Globe,
  Heart,
  Image as ImageIcon,
  Moon,
  Music,
  Plus,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  User,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import type { Profile, RoleplayCharacter } from '../types/andrenna';
import {
  ROLEPLAY_UNIVERSES,
  createRoleplayCharacter,
  switchProfileToCharacter,
} from '../lib/roleplayStore';

interface CreateCharacterModalProps {
  open: boolean;
  currentUser: Profile;
  onClose: () => void;
  onCharacterCreated: (
    character: RoleplayCharacter,
    switchedProfile?: Profile
  ) => void;
}

const PRESET_CHAR_AVATARS = [
  { id: 'wand', label: 'Pháp sư', icon: Wand2, bg: '#1E1B4B', fg: '#C7D2FE' },
  { id: 'swords', label: 'Hiệp sĩ', icon: Swords, bg: '#881337', fg: '#FECDD3' },
  { id: 'crown', label: 'Hoàng tộc', icon: Crown, bg: '#78350F', fg: '#FDE68A' },
  { id: 'moon', label: 'Dạ hành', icon: Moon, bg: '#0F172A', fg: '#E2E8F0' },
  { id: 'sparkles', label: 'Cyberpunk', icon: Sparkles, bg: '#312E81', fg: '#38BDF8' },
  { id: 'flame', label: 'Chiến binh', icon: Flame, bg: '#7C2D12', fg: '#FED7AA' },
  { id: 'book', label: 'Học giả', icon: BookOpen, bg: '#111111', fg: '#FACC15' },
  { id: 'coffee', label: 'Thường nhật', icon: Coffee, bg: '#14532D', fg: '#BBF7D0' },
];

const PRESET_CHAR_COVERS = [
  {
    id: 'cover-night',
    label: 'Đêm huyền ảo',
    css: 'linear-gradient(135deg, #0F172A 0%, #1E1B4B 50%, #312E81 100%)',
  },
  {
    id: 'cover-cyber',
    label: 'Neon Cyber',
    css: 'linear-gradient(135deg, #18181B 0%, #0369A1 50%, #0284C7 100%)',
  },
  {
    id: 'cover-ancient',
    label: 'Cổ phong & Kiếm',
    css: 'linear-gradient(135deg, #451A03 0%, #78350F 50%, #B45309 100%)',
  },
  {
    id: 'cover-yellow',
    label: 'Andrenna Gold',
    css: 'linear-gradient(135deg, #FEF08A 0%, #FACC15 60%, #EAB308 100%)',
  },
  {
    id: 'cover-calm',
    label: 'Bình minh êm dịu',
    css: 'linear-gradient(135deg, #E2E8F0 0%, #CBD5E1 50%, #94A3B8 100%)',
  },
  {
    id: 'cover-dark',
    label: 'Bóng đêm tối giản',
    css: 'linear-gradient(135deg, #262626 0%, #111111 60%, #000000 100%)',
  },
];

const SUGGESTED_TRAITS = [
  'Bình tĩnh trước biến cố',
  'Quan sát nhạy bén',
  'Giàu lòng trắc ẩn',
  'Hành tung bí ẩn',
  'Có khiếu hài hước tinh tế',
  'Nói ít hiểu nhiều',
  'Kỹ năng sinh tồn cao',
  'Yêu thích sự tĩnh lặng',
];

const SUGGESTED_RP_TAGS = [
  'Nhập vai bằng chữ (Text RP)',
  'Nhịp chậm 12h–24h',
  'Tôn trọng ranh giới OOC',
  'Văn phong nhẹ nhàng',
  'Kể chuyện sâu lắng',
  'Học đường & Thanh xuân',
  'Góc tối & Bí ẩn',
  'Ngẫu hứng tự nhiên',
];

async function compressImageFile(
  file: File,
  maxWidth: number,
  maxHeight: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Không thể đọc ảnh này.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Không thể tải tệp ảnh.'));
    reader.readAsDataURL(file);
  });
}

export const CreateCharacterModal: React.FC<CreateCharacterModalProps> = ({
  open,
  currentUser,
  onClose,
  onCharacterCreated,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Identity & Universe
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [nickname, setNickname] = useState('');
  const [selectedUniverse, setSelectedUniverse] = useState<string>(ROLEPLAY_UNIVERSES[0]);
  const [customUniverse, setCustomUniverse] = useState('');
  const [bio, setBio] = useState('');

  // Step 2: Visual & Appearance
  const [avatarMode, setAvatarMode] = useState<'preset' | 'upload'>('preset');
  const [selectedAvatarPreset, setSelectedAvatarPreset] = useState(PRESET_CHAR_AVATARS[0].id);
  const [uploadedAvatarUrl, setUploadedAvatarUrl] = useState('');

  const [coverMode, setCoverMode] = useState<'preset' | 'upload'>('preset');
  const [selectedCoverPreset, setSelectedCoverPreset] = useState(PRESET_CHAR_COVERS[0].id);
  const [uploadedCoverUrl, setUploadedCoverUrl] = useState('');

  const [gender, setGender] = useState('Nam');
  const [age, setAge] = useState('22 tuổi');

  // Step 3: Traits, Skills & Habits
  const [traits, setTraits] = useState<string[]>(['Quan sát nhạy bén', 'Giàu lòng trắc ẩn']);
  const [newTraitInput, setNewTraitInput] = useState('');
  const [habits, setHabits] = useState('Thích uống trà hoa cúc lúc đêm khuya, hay ghi chép nhật ký.');
  const [catchphrase, setCatchphrase] = useState('Gió đêm nay thì thầm điều gì với bạn thế?');
  const [comfortTags, setComfortTags] = useState<string[]>([
    'Nhập vai bằng chữ (Text RP)',
    'Nhịp chậm 12h–24h',
    'Tôn trọng ranh giới OOC',
  ]);

  // Step 4: Boundaries, Seeking & Finalize
  const [boundaries, setBoundaries] = useState(
    'Tôn trọng ranh giới OOC/IC, không can thiệp đời thực, giữ giao tiếp văn minh lịch sự.'
  );
  const [publicSeeking, setPublicSeeking] = useState(true);
  const [autoSwitchProfile, setAutoSwitchProfile] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const resolvedUniverse =
    selectedUniverse === 'Tự nhập vũ trụ riêng'
      ? customUniverse.trim() || 'Vũ trụ tự do'
      : selectedUniverse;

  const activeAvatarPreset =
    PRESET_CHAR_AVATARS.find((a) => a.id === selectedAvatarPreset) || PRESET_CHAR_AVATARS[0];
  const PresetIcon = activeAvatarPreset.icon;

  const currentCoverStyle =
    coverMode === 'upload' && uploadedCoverUrl
      ? { backgroundImage: `url(${uploadedCoverUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
      : {
          background:
            PRESET_CHAR_COVERS.find((c) => c.id === selectedCoverPreset)?.css ||
            PRESET_CHAR_COVERS[0].css,
        };

  // Step 1 Validation
  const handleNextFromStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError('Vui lòng nhập tên nhân vật.');
      return;
    }
    if (selectedUniverse === 'Tự nhập vũ trụ riêng' && !customUniverse.trim()) {
      setError('Vui lòng nhập tên bối cảnh / vũ trụ riêng.');
      return;
    }
    if (!bio.trim()) {
      setError('Vui lòng nhập tóm tắt bối cảnh xuất thân của nhân vật.');
      return;
    }
    setStep(2);
  };

  // Step 2 Validation
  const handleNextFromStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStep(3);
  };

  // Step 3 Validation
  const handleNextFromStep3 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (traits.length === 0) {
      setError('Vui lòng thêm ít nhất 1 đặc điểm hoặc kỹ năng cho nhân vật.');
      return;
    }
    setStep(4);
  };

  // Add trait handler
  const handleAddTrait = (trait: string) => {
    const trimmed = trait.trim();
    if (!trimmed || traits.includes(trimmed)) return;
    setTraits((prev) => [...prev, trimmed]);
    setNewTraitInput('');
  };

  // Toggle comfort tag
  const handleToggleTag = (tag: string) => {
    setComfortTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Avatar file upload handler
  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 240, 240);
      setUploadedAvatarUrl(compressed);
      setAvatarMode('upload');
    } catch {
      setError('Không thể xử lý ảnh đại diện vừa tải lên.');
    }
  };

  // Cover file upload handler
  const handleCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 900, 320);
      setUploadedCoverUrl(compressed);
      setCoverMode('upload');
    } catch {
      setError('Không thể xử lý ảnh bìa vừa tải lên.');
    }
  };

  // Final submit
  const handleFinalSubmit = async () => {
    setError(null);
    if (!displayName.trim()) {
      setError('Vui lòng nhập tên nhân vật.');
      setStep(1);
      return;
    }

    setSubmitting(true);
    try {
      const cleanHandle =
        handle.trim().replace(/^@+/, '').replace(/\s+/g, '_').toLowerCase() ||
        `${displayName.trim().toLowerCase().replace(/\s+/g, '_')}_rp`;

      const finalAvatar =
        avatarMode === 'upload' && uploadedAvatarUrl
          ? uploadedAvatarUrl
          : `preset:${selectedAvatarPreset}`;

      const finalCover =
        coverMode === 'upload' && uploadedCoverUrl
          ? uploadedCoverUrl
          : `preset:${selectedCoverPreset}`;

      const { character, profile: newProfile } = createRoleplayCharacter(
        {
          creator_id: currentUser.id,
          creator_name: currentUser.display_name,
          creator_handle: currentUser.handle,
          display_name: displayName.trim(),
          handle: cleanHandle,
          nickname: nickname.trim() || undefined,
          universe: resolvedUniverse,
          bio: bio.trim(),
          avatar_url: finalAvatar,
          cover_url: finalCover,
          gender: gender.trim(),
          age: age.trim(),
          traits,
          habits: habits.trim() || undefined,
          catchphrase: catchphrase.trim() || undefined,
          comfort_tags: comfortTags,
          boundaries: boundaries.trim() || undefined,
          public_seeking: publicSeeking,
        },
        currentUser
      );

      let switched: Profile | undefined = undefined;
      if (autoSwitchProfile) {
        switched = await switchProfileToCharacter(character);
      }

      onCharacterCreated(character, switched);
      onClose();
    } catch {
      setError('Không thể tạo nhân vật lúc này. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tạo nhân vật nhập vai mới"
    >
      <div className="w-full sm:max-w-3xl max-h-[92dvh] sm:max-h-[88vh] bg-white dark:bg-[#0E0E0E] sm:rounded-3xl rounded-t-3xl border border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-black/5 dark:border-white/10 flex items-center justify-between gap-4 shrink-0 bg-white dark:bg-[#0E0E0E]">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-base sm:text-lg font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                Tạo nhân vật Role-play (Persona)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#FEF9C3] dark:bg-[#2A2410] border border-[#FACC15]/60 text-[11px] font-semibold text-[#111111] dark:text-[#FDE68A] shrink-0">
                Bước {step}/4
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              {step === 1 && 'Thiết lập danh tính, biệt danh và vũ trụ bối cảnh'}
              {step === 2 && 'Ngoại hình, ảnh đại diện và ảnh bìa nhân vật'}
              {step === 3 && 'Kỹ năng, thói quen, nhãn nhập vai và câu chào kinh điển'}
              {step === 4 && 'Ranh giới an toàn, tìm bạn Role-play và chuyển đổi hồ sơ'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="w-9 h-9 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4-Step Progress Bar */}
        <div className="grid grid-cols-4 gap-1.5 px-5 py-2.5 bg-[#FAFAFA] dark:bg-[#141414] border-b border-black/5 dark:border-white/5">
          {[
            { num: 1, label: 'Danh tính' },
            { num: 2, label: 'Ngoại hình' },
            { num: 3, label: 'Tính cách' },
            { num: 4, label: 'Ranh giới' },
          ].map((s) => (
            <div key={s.num} className="space-y-1">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  s.num <= step ? 'bg-[#FACC15]' : 'bg-neutral-200 dark:bg-neutral-800'
                }`}
              />
              <div
                className={`text-[10px] font-medium hidden sm:block truncate ${
                  s.num === step
                    ? 'text-[#111111] dark:text-[#F5F5F5] font-semibold'
                    : 'text-neutral-400 dark:text-neutral-600'
                }`}
              >
                {s.num}. {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Error notification banner */}
        {error && (
          <div className="mx-5 mt-4 flex items-start gap-2.5 rounded-2xl bg-red-50 dark:bg-red-950/60 px-4 py-3 text-xs text-red-900 dark:text-red-200 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Step Forms Scrollable Body */}
        <div className="flex-1 overflow-y-auto calm-scroll px-5 py-5 space-y-6">
          {/* STEP 1: Identity & Universe */}
          {step === 1 && (
            <form onSubmit={handleNextFromStep1} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="char-name"
                    className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                  >
                    Tên nhân vật <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="char-name"
                    type="text"
                    required
                    maxLength={50}
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      if (!handle) {
                        setHandle(
                          e.target.value
                            .trim()
                            .toLowerCase()
                            .replace(/\s+/g, '_')
                            .replace(/[^a-z0-9_]/g, '')
                        );
                      }
                    }}
                    placeholder="Ví dụ: Kaelen Vesper, Lâm Dạ Uyển, Aria..."
                    className="w-full min-h-[46px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#222222]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="char-handle"
                    className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                  >
                    Tên định danh (@handle)
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-4 text-xs text-neutral-400">@</span>
                    <input
                      id="char-handle"
                      type="text"
                      maxLength={30}
                      value={handle}
                      onChange={(e) =>
                        setHandle(
                          e.target.value
                            .replace(/^@+/, '')
                            .replace(/\s+/g, '_')
                            .toLowerCase()
                        )
                      }
                      placeholder="kaelen_vesper"
                      className="w-full min-h-[46px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1A1A1A] pl-8 pr-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="char-nickname"
                  className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                >
                  Biệt danh & Cách xưng hô (Pronouns)
                </label>
                <input
                  id="char-nickname"
                  type="text"
                  maxLength={60}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Ví dụ: Thầy bói ánh sao / Xưng: Ta - Bạn (Hắn / Nàng)"
                  className="w-full min-h-[44px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-4 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none"
                />
              </div>

              {/* Universe / Setting Selector */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Vũ trụ & Bối cảnh thế giới <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[...ROLEPLAY_UNIVERSES, 'Tự nhập vũ trụ riêng'].map((uni) => {
                    const active = selectedUniverse === uni;
                    return (
                      <button
                        key={uni}
                        type="button"
                        onClick={() => setSelectedUniverse(uni)}
                        className={`text-left p-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer truncate ${
                          active
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] shadow-xs'
                            : 'bg-[#F5F5F5] hover:bg-[#EAEAEA] dark:bg-[#1A1A1A] dark:hover:bg-[#222222] text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        {uni}
                      </button>
                    );
                  })}
                </div>

                {selectedUniverse === 'Tự nhập vũ trụ riêng' && (
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={customUniverse}
                    onChange={(e) => setCustomUniverse(e.target.value)}
                    placeholder="Nhập tên vũ trụ riêng của bạn (ví dụ: Steampunk Luân Đôn 1890, Hậu Tận Thế...)"
                    className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#1A1A1A] px-3.5 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 border border-[#FACC15] focus:outline-none"
                  />
                )}
              </div>

              {/* Bio & Backstory */}
              <div className="space-y-1.5">
                <label
                  htmlFor="char-bio"
                  className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                >
                  Tiểu sử & Bối cảnh xuất thân <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="char-bio"
                  required
                  rows={3}
                  maxLength={300}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Giới thiệu xuất thân, thân phận, hoàn cảnh hiện tại và động cơ của nhân vật khi lang thang trong thế giới này..."
                  className="w-full rounded-2xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none resize-none leading-relaxed"
                />
                <div className="text-right text-[11px] text-neutral-400">
                  {bio.length}/300 ký tự
                </div>
              </div>
            </form>
          )}

          {/* STEP 2: Visual & Appearance with Live Preview */}
          {step === 2 && (
            <form onSubmit={handleNextFromStep2} className="space-y-6">
              {/* Live Preview Character Card */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                  Xem trước hồ sơ nhân vật
                </span>
                <div className="rounded-3xl border border-black/10 dark:border-white/10 overflow-hidden bg-white dark:bg-[#161616] shadow-sm">
                  <div
                    className="h-28 sm:h-32 w-full relative transition-all"
                    style={currentCoverStyle}
                  >
                    <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-black/60 backdrop-blur-xs text-[11px] font-medium text-white">
                      {resolvedUniverse}
                    </div>
                  </div>

                  <div className="px-5 pb-5 -mt-8 flex items-start gap-4">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-md ring-4 ring-white dark:ring-[#161616] shrink-0 bg-white dark:bg-[#111111] flex items-center justify-center">
                      {avatarMode === 'upload' && uploadedAvatarUrl ? (
                        <img
                          src={uploadedAvatarUrl}
                          alt={displayName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center"
                          style={{
                            backgroundColor: activeAvatarPreset.bg,
                            color: activeAvatarPreset.fg,
                          }}
                        >
                          <PresetIcon className="w-8 h-8" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 pt-8 space-y-1 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-base sm:text-lg font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                          {displayName || 'Tên nhân vật'}
                        </h3>
                        <span className="text-xs text-neutral-400 font-mono">
                          @{handle || 'handle'}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {nickname ? `${nickname} · ` : ''}{gender} · {age}
                      </div>
                      <p className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 leading-relaxed pt-0.5">
                        {bio || 'Tiểu sử nhân vật sẽ xuất hiện ở đây...'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Avatar Selector */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Ảnh đại diện nhân vật (Avatar)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] underline underline-offset-4 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải ảnh từ máy</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFile}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {PRESET_CHAR_AVATARS.map((av) => {
                    const active = avatarMode === 'preset' && selectedAvatarPreset === av.id;
                    const AvIcon = av.icon;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => {
                          setSelectedAvatarPreset(av.id);
                          setAvatarMode('preset');
                        }}
                        className={`h-13 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                          active
                            ? 'ring-2 ring-[#111111] dark:ring-[#F5F5F5] ring-offset-2 dark:ring-offset-[#0E0E0E]'
                            : 'opacity-85 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: av.bg, color: av.fg }}
                        title={av.label}
                      >
                        <AvIcon className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cover Selector */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Ảnh bìa nhân vật (Cover)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] underline underline-offset-4 cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Tải ảnh bìa riêng</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverFile}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {PRESET_CHAR_COVERS.map((cov) => {
                    const active = coverMode === 'preset' && selectedCoverPreset === cov.id;
                    return (
                      <button
                        key={cov.id}
                        type="button"
                        onClick={() => {
                          setSelectedCoverPreset(cov.id);
                          setCoverMode('preset');
                        }}
                        className={`h-14 rounded-2xl p-2.5 text-left flex items-end transition-all cursor-pointer ${
                          active
                            ? 'ring-2 ring-[#111111] dark:ring-[#F5F5F5] ring-offset-2 dark:ring-offset-[#0E0E0E]'
                            : 'opacity-90 hover:opacity-100'
                        }`}
                        style={{ background: cov.css }}
                      >
                        <span className="px-2 py-0.5 rounded-full bg-white/85 text-[10px] font-semibold text-[#111111]">
                          {cov.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gender & Age */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Giới tính nhân vật
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full h-11 rounded-xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-3 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Phi nhị nguyên (Non-binary)">Phi nhị nguyên (Non-binary)</option>
                    <option value="Thần thoại / Vô tính">Thần thoại / Vô tính</option>
                    <option value="Bí ẩn / Tự do">Bí ẩn / Tự do</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Tuổi / Giai đoạn
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Ví dụ: 19 tuổi, 300 tuổi, Chưa rõ..."
                    className="w-full h-11 rounded-xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-3.5 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  />
                </div>
              </div>
            </form>
          )}

          {/* STEP 3: Traits, Habits, Catchphrase & Roleplay Style */}
          {step === 3 && (
            <form onSubmit={handleNextFromStep3} className="space-y-5">
              {/* Special Traits / Skills */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Đặc điểm & Kỹ năng nổi bật
                </label>
                <div className="flex flex-wrap gap-2">
                  {traits.map((tr, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1.5 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <span>{tr}</span>
                      <button
                        type="button"
                        onClick={() => setTraits((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Xóa đặc điểm"
                        className="hover:opacity-75 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newTraitInput}
                    onChange={(e) => setNewTraitInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTrait(newTraitInput);
                      }
                    }}
                    placeholder="Thêm đặc điểm (ví dụ: Thuật sư bóng tối, Đàn piano, Bình tĩnh...)"
                    className="flex-1 min-h-[42px] rounded-xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-3.5 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddTrait(newTraitInput)}
                    disabled={!newTraitInput.trim()}
                    className="min-h-[42px] px-4 rounded-xl bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium cursor-pointer disabled:opacity-40"
                  >
                    Thêm
                  </button>
                </div>

                {/* Suggestions */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {SUGGESTED_TRAITS.filter((st) => !traits.includes(st)).slice(0, 5).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleAddTrait(st)}
                      className="px-2.5 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-[11px] text-neutral-600 dark:text-neutral-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5" />
                      <span>{st}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Habits & Quirks */}
              <div className="space-y-1.5">
                <label
                  htmlFor="char-habits"
                  className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                >
                  Thói quen, sở thích & Điểm yếu
                </label>
                <input
                  id="char-habits"
                  type="text"
                  maxLength={160}
                  value={habits}
                  onChange={(e) => setHabits(e.target.value)}
                  placeholder="Ví dụ: Thích uống trà hoa cúc lúc đêm khuya, sợ sấm sét, luôn mang theo cuốn sổ tay cũ..."
                  className="w-full min-h-[44px] rounded-xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-4 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none"
                />
              </div>

              {/* Catchphrase / Starter Greeting */}
              <div className="space-y-1.5">
                <label
                  htmlFor="char-catchphrase"
                  className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                >
                  Lời mở đầu kinh điển / Khẩu hiệu của nhân vật
                </label>
                <input
                  id="char-catchphrase"
                  type="text"
                  maxLength={180}
                  value={catchphrase}
                  onChange={(e) => setCatchphrase(e.target.value)}
                  placeholder="Ví dụ: Gió đêm nay thì thầm điều gì với bạn thế? Ngồi xuống sưởi ấm cùng ta nhé."
                  className="w-full min-h-[44px] rounded-xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-4 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none"
                />
              </div>

              {/* Roleplay Comfort Tags */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Phong cách & Nhãn thoải mái nhập vai
                </label>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_RP_TAGS.map((tag) => {
                    const active = comfortTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleTag(tag)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#FEF9C3] dark:bg-[#2A2410] border border-[#FACC15] text-[#111111] dark:text-[#FDE68A]'
                            : 'bg-[#F4F4F4] dark:bg-[#1A1A1A] text-neutral-600 dark:text-neutral-400 border border-transparent'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 text-[#CA8A04] dark:text-[#FACC15]" />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          )}

          {/* STEP 4: Boundaries, Seeking & Finalize */}
          {step === 4 && (
            <div className="space-y-6">
              {/* Boundaries & OOC Safety */}
              <div className="space-y-1.5">
                <label
                  htmlFor="char-boundaries"
                  className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                >
                  Ranh giới nhập vai & Lưu ý OOC (Out of Character)
                </label>
                <textarea
                  id="char-boundaries"
                  rows={2}
                  maxLength={200}
                  value={boundaries}
                  onChange={(e) => setBoundaries(e.target.value)}
                  placeholder="Ghi chú về ranh giới an toàn, nhịp độ trả lời mong đợi, hoặc nội dung không nhận nhập vai..."
                  className="w-full rounded-2xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-4 py-2.5 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none resize-none leading-relaxed"
                />
              </div>

              {/* Profile Integration & Discovery Checkboxes */}
              <div className="space-y-3 p-4 rounded-2xl bg-[#F8F8F8] dark:bg-[#161616] border border-black/5 dark:border-white/5">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSwitchProfile}
                    onChange={(e) => setAutoSwitchProfile(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#111111] dark:accent-[#F5F5F5] cursor-pointer"
                  />
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      Chuyển đăng nhập sang hồ sơ nhân vật này ngay sau khi tạo
                    </span>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                      Bạn có thể trải nghiệm toàn bộ ứng dụng (Journals, Frames, Signals, Chat) dưới danh nghĩa nhân vật này, và có thể đổi lại bất cứ lúc nào.
                    </p>
                  </div>
                </label>

                <div className="border-t border-black/5 dark:border-white/5 pt-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={publicSeeking}
                      onChange={(e) => setPublicSeeking(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded accent-[#111111] dark:accent-[#F5F5F5] cursor-pointer"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                        Hiển thị nhân vật trong mục "Tìm kiếm bạn Role-play"
                      </span>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                        Cho phép các thành viên khác nhìn thấy nhân vật của bạn và chủ động mở lời nhắn tin nhập vai 1-1.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Summary Card */}
              <div className="p-4 rounded-2xl bg-[#FEF9C3]/50 dark:bg-[#2A2410]/50 border border-[#FACC15]/60 flex items-center justify-between gap-3 flex-wrap">
                <div className="space-y-0.5">
                  <div className="font-display text-sm font-semibold text-[#111111] dark:text-[#FDE68A]">
                    {displayName} (@{handle || 'handle'})
                  </div>
                  <div className="text-xs text-neutral-600 dark:text-neutral-300">
                    {resolvedUniverse} · {gender} · {traits.length} kỹ năng đặc điểm
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#FACC15] text-[#111111] text-xs font-semibold">
                  Hồ sơ hoàn chỉnh
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Navigation Footer */}
        <div className="px-5 py-4 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-3 shrink-0 bg-white dark:bg-[#0E0E0E]">
          <div>
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep((prev) => (prev - 1) as 1 | 2 | 3);
                }}
                className="min-h-[44px] px-4 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
              >
                Hủy
              </button>
            )}
          </div>

          <div>
            {step < 4 ? (
              <button
                type="button"
                onClick={(e) => {
                  if (step === 1) handleNextFromStep1(e);
                  else if (step === 2) handleNextFromStep2(e);
                  else if (step === 3) handleNextFromStep3(e);
                }}
                className="min-h-[44px] px-6 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Tiếp tục</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleFinalSubmit}
                className="min-h-[44px] px-6 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shadow-sm"
              >
                <Check className="w-4 h-4" />
                <span>{submitting ? 'Đang tạo hồ sơ...' : 'Tạo nhân vật & Bắt đầu'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
