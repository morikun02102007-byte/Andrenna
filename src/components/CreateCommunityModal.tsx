import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Coffee,
  Copy,
  Flame,
  Globe,
  Heart,
  Image as ImageIcon,
  Moon,
  Music,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  COMMUNITY_CATEGORIES,
  type CommunityCategoryId,
  type CommunityDraft,
  type CustomCommunity,
  type Profile,
} from '../types/andrenna';
import { createCustomCommunity } from '../lib/communityStore';

interface CreateCommunityModalProps {
  open: boolean;
  currentUser: Profile;
  communityProfiles: Profile[];
  onClose: () => void;
  onCreated: (createdCommunity: CustomCommunity) => void;
}

const PRESET_AVATARS = [
  { id: 'book', label: 'Đọc sách', icon: BookOpen, bg: '#111111', fg: '#FACC15' },
  { id: 'coffee', label: 'Trà & Cà phê', icon: Coffee, bg: '#FACC15', fg: '#111111' },
  { id: 'moon', label: 'Đêm tĩnh', icon: Moon, bg: '#1E293B', fg: '#F8FAFC' },
  { id: 'flame', label: 'Lửa ấm', icon: Flame, bg: '#EA580C', fg: '#FFFFFF' },
  { id: 'music', label: 'Âm nhạc', icon: Music, bg: '#0F172A', fg: '#38BDF8' },
  { id: 'heart', label: 'Tâm sự', icon: Heart, bg: '#BE185D', fg: '#FDF2F8' },
  { id: 'sparkles', label: 'Sáng tạo', icon: Sparkles, bg: '#4338CA', fg: '#EEF2FF' },
  { id: 'users', label: 'Kết nối', icon: Users, bg: '#14532D', fg: '#DCFCE7' },
];

const PRESET_COVERS = [
  {
    id: 'cover-yellow',
    label: 'Andrenna Gold',
    css: 'linear-gradient(135deg, #FEF08A 0%, #FACC15 60%, #EAB308 100%)',
  },
  {
    id: 'cover-dark',
    label: 'Minimalist Black',
    css: 'linear-gradient(135deg, #262626 0%, #111111 60%, #000000 100%)',
  },
  {
    id: 'cover-calm',
    label: 'Sage Calm',
    css: 'linear-gradient(135deg, #E2E8F0 0%, #CBD5E1 50%, #94A3B8 100%)',
  },
  {
    id: 'cover-sunset',
    label: 'Warm Sunset',
    css: 'linear-gradient(135deg, #FED7AA 0%, #FDBA74 50%, #FB923C 100%)',
  },
  {
    id: 'cover-night',
    label: 'Deep Midnight',
    css: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 50%, #1E293B 100%)',
  },
  {
    id: 'cover-aurora',
    label: 'Gentle Breeze',
    css: 'linear-gradient(135deg, #CCFBF1 0%, #99F6E4 50%, #5EEAD4 100%)',
  },
];

const SUGGESTED_RULES = [
  'Tôn trọng sự riêng tư và ranh giới giao tiếp của từng thành viên',
  'Giao tiếp văn minh, chân thành, tuyệt đối không phán xét',
  'Nhịp độ phản hồi tự nhiên, không giục rep hay gửi tin nhắn dồn dập',
  'Không chia sẻ quảng cáo thương mại hoặc nội dung gây hại',
  'Cùng nhau giữ gìn không gian an toàn và cảm giác an tâm',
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

export const CreateCommunityModal: React.FC<CreateCommunityModalProps> = ({
  open,
  currentUser,
  communityProfiles,
  onClose,
  onCreated,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Info & Category
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CommunityCategoryId | 'custom'>(
    'quiet'
  );
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [customTag, setCustomTag] = useState('');

  // Step 2: Avatar & Cover
  const [avatarMode, setAvatarMode] = useState<'preset' | 'upload'>('preset');
  const [selectedAvatarPreset, setSelectedAvatarPreset] = useState(PRESET_AVATARS[0].id);
  const [uploadedAvatarUrl, setUploadedAvatarUrl] = useState('');

  const [coverMode, setCoverMode] = useState<'preset' | 'upload'>('preset');
  const [selectedCoverPreset, setSelectedCoverPreset] = useState(PRESET_COVERS[0].id);
  const [uploadedCoverUrl, setUploadedCoverUrl] = useState('');

  // Step 3: Community Rules & Starter Prompt
  const [rules, setRules] = useState<string[]>([
    'Tôn trọng sự riêng tư và ranh giới cá nhân',
    'Giao tiếp văn minh, chân thành và không phán xét',
    'Nhịp độ phản hồi tự nhiên, không giục rep',
  ]);
  const [newRuleInput, setNewRuleInput] = useState('');
  const [starterPrompt, setStarterPrompt] = useState(
    'Chào mọi người! Rất vui vì có bạn ở đây. Hãy chia sẻ đôi dòng về khoảnh khắc hôm nay nhé.'
  );

  // Step 4: Member Invitation & Confirmation
  const [invitedMemberIds, setInvitedMemberIds] = useState<string[]>([]);
  const [inviteSearchQuery, setInviteSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Filtered members for invitation
  const availableMembers = useMemo(() => {
    const q = inviteSearchQuery.trim().toLowerCase();
    const otherMembers = communityProfiles.filter((p) => p.id !== currentUser.id);
    if (!q) return otherMembers;
    return otherMembers.filter(
      (m) =>
        m.display_name.toLowerCase().includes(q) ||
        m.handle.toLowerCase().includes(q) ||
        (m.comfort_tags || []).some((t) => t.toLowerCase().includes(q))
    );
  }, [communityProfiles, currentUser.id, inviteSearchQuery]);

  if (!open) return null;

  const currentCoverStyle =
    coverMode === 'upload' && uploadedCoverUrl
      ? { backgroundImage: `url(${uploadedCoverUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
      : {
          background:
            PRESET_COVERS.find((c) => c.id === selectedCoverPreset)?.css || PRESET_COVERS[0].css,
        };

  const activeAvatarPreset =
    PRESET_AVATARS.find((a) => a.id === selectedAvatarPreset) || PRESET_AVATARS[0];
  const PresetIcon = activeAvatarPreset.icon;

  const resolvedCategoryLabel =
    selectedCategory === 'custom'
      ? customCategoryName.trim() || 'Danh mục riêng'
      : COMMUNITY_CATEGORIES.find((c) => c.id === selectedCategory)?.label || 'Cộng đồng';

  const resolvedTag =
    selectedCategory === 'custom'
      ? (customTag.trim() ? (customTag.startsWith('#') ? customTag : `#${customTag}`) : '#CộngĐồngRiêng')
      : COMMUNITY_CATEGORIES.find((c) => c.id === selectedCategory)?.defaultTag || 'Ưu tiên nhắn tin';

  // Step 1 Validation & Next
  const handleNextFromStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Vui lòng nhập tên cộng đồng.');
      return;
    }
    if (selectedCategory === 'custom' && !customCategoryName.trim()) {
      setError('Vui lòng nhập tên danh mục riêng của bạn.');
      return;
    }
    setStep(2);
  };

  // Step 2 Validation & Next
  const handleNextFromStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStep(3);
  };

  // Step 3 Validation & Next
  const handleNextFromStep3 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (rules.length === 0) {
      setError('Vui lòng đặt ít nhất 1 quy tắc để giữ không gian an toàn.');
      return;
    }
    setStep(4);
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

  // Add rule handler
  const handleAddRule = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (rules.includes(trimmed)) return;
    setRules((prev) => [...prev, trimmed]);
    setNewRuleInput('');
  };

  const handleRemoveRule = (index: number) => {
    setRules((prev) => prev.filter((_, i) => i !== index));
  };

  // Toggle member invite
  const handleToggleInviteMember = (memberId: string) => {
    setInvitedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  // Copy invite link
  const handleCopyInviteLink = () => {
    if (typeof window === 'undefined') return;
    const dummyLink = `${window.location.origin}/community/invite/${encodeURIComponent(
      title.trim().toLowerCase().replace(/\s+/g, '-') || 'join'
    )}`;
    navigator.clipboard?.writeText(dummyLink).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    });
  };

  // Final Create Community Handler
  const handleFinalSubmit = () => {
    setError(null);
    if (!title.trim()) {
      setError('Vui lòng nhập tên cộng đồng.');
      setStep(1);
      return;
    }
    setSubmitting(true);
    try {
      const finalAvatar = avatarMode === 'upload' && uploadedAvatarUrl ? uploadedAvatarUrl : `preset:${selectedAvatarPreset}`;
      const finalCover = coverMode === 'upload' && uploadedCoverUrl ? uploadedCoverUrl : `preset:${selectedCoverPreset}`;

      const draft: CommunityDraft = {
        title: title.trim(),
        category: selectedCategory,
        category_label: resolvedCategoryLabel,
        tag: resolvedTag,
        note: note.trim() || 'Không gian kết nối chân thành, tôn trọng sự riêng tư và nhịp điệu của nhau.',
        rules: rules.length > 0 ? rules : ['Tôn trọng ranh giới và nhịp độ của nhau.'],
        starter_prompt: starterPrompt.trim() || 'Chào mọi người! Rất vui được gặp bạn.',
        art_variant: 0,
        avatar_url: finalAvatar,
        cover_url: finalCover,
        custom_category_name: selectedCategory === 'custom' ? customCategoryName.trim() : undefined,
        invited_members: invitedMemberIds,
        invite_code: Math.random().toString(36).slice(2, 8).toUpperCase(),
        member_count: 1 + invitedMemberIds.length,
      };

      const created = createCustomCommunity(draft, currentUser, 'Cộng đồng tự tạo');
      onCreated(created);
      onClose();
    } catch {
      setError('Đã có lỗi xảy ra khi tạo cộng đồng. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tạo cộng đồng mới"
    >
      <div className="w-full sm:max-w-3xl max-h-[92dvh] sm:max-h-[88vh] bg-white dark:bg-[#0E0E0E] sm:rounded-3xl rounded-t-3xl border border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header & Progress Indicator */}
        <div className="px-5 py-4 border-b border-black/5 dark:border-white/10 flex items-center justify-between gap-4 shrink-0 bg-white dark:bg-[#0E0E0E]">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-base sm:text-lg font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                Tạo cộng đồng mới
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#FEF9C3] dark:bg-[#2A2410] border border-[#FACC15]/60 text-[11px] font-semibold text-[#111111] dark:text-[#FDE68A] shrink-0">
                Bước {step}/4
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              {step === 1 && 'Nhập tên, mô tả và chọn danh mục cộng đồng'}
              {step === 2 && 'Chọn ảnh đại diện & ảnh bìa cho cộng đồng'}
              {step === 3 && 'Đặt quy tắc an toàn & lời mở đầu chào đón'}
              {step === 4 && 'Mời thành viên & xác nhận tạo cộng đồng'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ tạo cộng đồng"
            className="w-9 h-9 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4-Step Progress Bar */}
        <div className="grid grid-cols-4 gap-1.5 px-5 py-2.5 bg-[#FAFAFA] dark:bg-[#141414] border-b border-black/5 dark:border-white/5">
          {[
            { num: 1, label: 'Thông tin' },
            { num: 2, label: 'Ảnh & Bìa' },
            { num: 3, label: 'Quy tắc' },
            { num: 4, label: 'Mời người' },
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
          {/* STEP 1: Basic Info & Categories */}
          {step === 1 && (
            <form id="comm-step-1" onSubmit={handleNextFromStep1} className="space-y-5">
              <div className="space-y-1.5">
                <label
                  htmlFor="comm-title"
                  className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                >
                  Tên cộng đồng <span className="text-red-500">*</span>
                </label>
                <input
                  id="comm-title"
                  type="text"
                  required
                  maxLength={60}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Góc Đọc Sách Đêm Khuya, Co-working Tĩnh Lặng..."
                  className="w-full min-h-[46px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#222222]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="comm-note"
                  className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                >
                  Mô tả không gian & Ý định
                </label>
                <textarea
                  id="comm-note"
                  rows={3}
                  maxLength={240}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Kể ngắn gọn về không khí, chủ đề hoặc đối tượng mà cộng đồng này muốn mở rộng kết nối..."
                  className="w-full rounded-2xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#222222] resize-none"
                />
                <div className="text-right text-[11px] text-neutral-400">
                  {note.length}/240 ký tự
                </div>
              </div>

              {/* Category Picker with Custom Category Option */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Chọn danh mục phù hợp
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    Có thể chọn sẵn hoặc tự tạo riêng
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {COMMUNITY_CATEGORIES.map((cat) => {
                    const active = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                          active
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] border-transparent shadow-sm'
                            : 'bg-[#F9F9F9] hover:bg-[#F0F0F0] dark:bg-[#181818] dark:hover:bg-[#202020] border-black/5 dark:border-white/5 text-[#111111] dark:text-[#F5F5F5]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-xs font-semibold">
                            {cat.label}
                          </span>
                          {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </div>
                        <p
                          className={`text-[11px] leading-relaxed ${
                            active
                              ? 'text-neutral-300 dark:text-neutral-600'
                              : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {cat.description}
                        </p>
                      </button>
                    );
                  })}

                  {/* Create Custom Category Card */}
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('custom')}
                    className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                      selectedCategory === 'custom'
                        ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] border-transparent shadow-sm'
                        : 'bg-[#FEF9C3]/50 hover:bg-[#FEF9C3] dark:bg-[#2A2410]/50 dark:hover:bg-[#2A2410] border-[#FACC15]/60 text-[#111111] dark:text-[#F5F5F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center gap-1.5 font-display text-xs font-semibold">
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tạo danh mục riêng</span>
                      </div>
                      {selectedCategory === 'custom' && (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </div>
                    <p
                      className={`text-[11px] leading-relaxed ${
                        selectedCategory === 'custom'
                          ? 'text-neutral-300 dark:text-neutral-600'
                          : 'text-neutral-600 dark:text-neutral-400'
                      }`}
                    >
                      Tự đặt tên danh mục theo sở thích riêng (ví dụ: Board Game, Thơ Ca, Zen Tea...)
                    </p>
                  </button>
                </div>

                {/* Custom Category Input Subform */}
                {selectedCategory === 'custom' && (
                  <div className="p-4 rounded-2xl bg-[#FEF9C3]/40 dark:bg-[#2A2410]/40 border border-[#FACC15]/40 space-y-3 animate-in fade-in">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="custom-cat-name"
                          className="block text-[11px] font-semibold text-[#111111] dark:text-[#F5F5F5] mb-1"
                        >
                          Tên danh mục riêng <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="custom-cat-name"
                          type="text"
                          required
                          maxLength={40}
                          value={customCategoryName}
                          onChange={(e) => {
                            setCustomCategoryName(e.target.value);
                            if (!customTag) {
                              setCustomTag(
                                `#${e.target.value.trim().replace(/\s+/g, '')}`
                              );
                            }
                          }}
                          placeholder="Ví dụ: Board Game & Trò Chơi Trí Tuệ"
                          className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#1A1A1A] px-3 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none border border-black/10 dark:border-white/10"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="custom-tag-name"
                          className="block text-[11px] font-semibold text-[#111111] dark:text-[#F5F5F5] mb-1"
                        >
                          Thẻ nhận diện (Tag)
                        </label>
                        <input
                          id="custom-tag-name"
                          type="text"
                          maxLength={30}
                          value={customTag}
                          onChange={(e) => setCustomTag(e.target.value)}
                          placeholder="#BoardGame"
                          className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#1A1A1A] px-3 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none border border-black/10 dark:border-white/10"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </form>
          )}

          {/* STEP 2: Avatar & Cover with Live Preview */}
          {step === 2 && (
            <form id="comm-step-2" onSubmit={handleNextFromStep2} className="space-y-6">
              {/* Live Preview Card */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                  Xem trước diện mạo cộng đồng
                </span>
                <div className="rounded-3xl border border-black/10 dark:border-white/10 overflow-hidden bg-white dark:bg-[#181818] shadow-sm">
                  {/* Cover Header */}
                  <div
                    className="h-28 sm:h-32 w-full relative transition-all"
                    style={currentCoverStyle}
                  >
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-xs text-[11px] font-medium text-white">
                      {resolvedCategoryLabel}
                    </div>
                  </div>

                  {/* Body with Avatar */}
                  <div className="px-5 pb-5 -mt-8 flex items-start gap-4">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-md ring-4 ring-white dark:ring-[#181818] shrink-0 bg-white dark:bg-[#111111] flex items-center justify-center">
                      {avatarMode === 'upload' && uploadedAvatarUrl ? (
                        <img
                          src={uploadedAvatarUrl}
                          alt="Avatar cộng đồng"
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

                    <div className="min-w-0 pt-8 space-y-1">
                      <h3 className="font-display text-base sm:text-lg font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                        {title.trim() || 'Tên cộng đồng của bạn'}
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                        {note.trim() || 'Mô tả không gian và ý định kết nối của bạn...'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Avatar Selector */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Ảnh đại diện cộng đồng (Avatar)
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
                  {PRESET_AVATARS.map((av) => {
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
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Ảnh bìa cộng đồng (Cover)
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
                  {PRESET_COVERS.map((cov) => {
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
            </form>
          )}

          {/* STEP 3: Community Safe Rules & Starter Prompt */}
          {step === 3 && (
            <form id="comm-step-3" onSubmit={handleNextFromStep3} className="space-y-5">
              <div className="space-y-1">
                <h3 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Quy tắc văn minh của cộng đồng
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Thiết lập các ranh giới lành mạnh để thành viên luôn cảm thấy yên tâm khi tham gia.
                </p>
              </div>

              {/* Active Rules List */}
              <div className="space-y-2">
                {rules.map((rule, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F6F6F6] dark:bg-[#181818]"
                  >
                    <div className="flex items-start gap-2.5 text-xs text-[#111111] dark:text-[#F5F5F5] leading-relaxed min-w-0">
                      <span className="font-semibold text-neutral-400 dark:text-neutral-500 tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span className="break-words">{rule}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveRule(idx)}
                      aria-label="Xóa quy tắc này"
                      className="w-7 h-7 rounded-full hover:bg-neutral-200 dark:hover:bg-[#262626] text-neutral-400 hover:text-red-500 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add Custom Rule Input */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newRuleInput}
                  onChange={(e) => setNewRuleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddRule(newRuleInput);
                    }
                  }}
                  placeholder="Thêm quy tắc mới cho cộng đồng..."
                  className="flex-1 min-h-[42px] rounded-xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-3.5 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddRule(newRuleInput)}
                  disabled={!newRuleInput.trim()}
                  className="min-h-[42px] px-4 rounded-xl bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium cursor-pointer disabled:opacity-40"
                >
                  Thêm
                </button>
              </div>

              {/* Quick Suggestion Chips */}
              <div className="space-y-2 pt-2">
                <span className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
                  Gợi ý thêm nhanh:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_RULES.filter((sr) => !rules.includes(sr)).map((sr, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAddRule(sr)}
                      className="px-3 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-[11px] text-neutral-600 dark:text-neutral-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{sr}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Starter Prompt */}
              <div className="space-y-1.5 pt-3 border-t border-black/5 dark:border-white/5">
                <label
                  htmlFor="comm-starter"
                  className="block text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                >
                  Lời mở đầu gợi ý khi thành viên mới tham gia
                </label>
                <input
                  id="comm-starter"
                  type="text"
                  value={starterPrompt}
                  onChange={(e) => setStarterPrompt(e.target.value)}
                  placeholder="Ví dụ: Chào mọi người! Rất vui được gặp bạn..."
                  className="w-full min-h-[44px] rounded-xl bg-[#F5F5F5] dark:bg-[#1A1A1A] px-4 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none"
                />
              </div>
            </form>
          )}

          {/* STEP 4: Invite Members & Complete */}
          {step === 4 && (
            <div className="space-y-6">
              {/* Summary Pill Bar */}
              <div className="p-4 rounded-2xl bg-[#FEF9C3]/50 dark:bg-[#2A2410]/50 border border-[#FACC15]/60 flex items-center justify-between gap-3 flex-wrap">
                <div className="space-y-0.5">
                  <div className="font-display text-sm font-semibold text-[#111111] dark:text-[#FDE68A]">
                    {title}
                  </div>
                  <div className="text-xs text-neutral-600 dark:text-neutral-300">
                    {resolvedCategoryLabel} · {rules.length} quy tắc · {1 + invitedMemberIds.length} thành viên
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#FACC15] text-[#111111] text-xs font-semibold">
                  Sẵn sàng tạo
                </span>
              </div>

              {/* Invite Link Sharing Box */}
              <div className="p-4 rounded-2xl bg-[#F6F6F6] dark:bg-[#181818] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Liên kết mời tham gia trực tiếp
                  </span>
                  {copiedLink && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Đã sao chép link</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#111111] text-xs text-neutral-500 dark:text-neutral-400 truncate border border-black/5 dark:border-white/5 font-mono select-all">
                    https://andrenna.app/c/{encodeURIComponent(title.trim().toLowerCase().replace(/\s+/g, '-')) || 'join'}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyInviteLink}
                    className="min-h-[40px] px-4 rounded-xl bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Sao chép</span>
                  </button>
                </div>
              </div>

              {/* Member Invitation List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Mời người quen từ cộng đồng ({invitedMemberIds.length} đã chọn)
                  </span>
                </div>

                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 absolute left-3.5 text-neutral-400" />
                  <input
                    type="text"
                    value={inviteSearchQuery}
                    onChange={(e) => setInviteSearchQuery(e.target.value)}
                    placeholder="Tìm theo tên thành viên hoặc @handle..."
                    className="w-full min-h-[40px] rounded-xl bg-[#F5F5F5] dark:bg-[#1A1A1A] pl-9 pr-4 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none"
                  />
                </div>

                <div className="max-h-56 overflow-y-auto calm-scroll space-y-2 pr-1">
                  {availableMembers.length === 0 ? (
                    <div className="py-6 text-center text-xs text-neutral-400">
                      Không tìm thấy thành viên phù hợp
                    </div>
                  ) : (
                    availableMembers.map((member) => {
                      const isInvited = invitedMemberIds.includes(member.id);
                      return (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#F9F9F9] dark:bg-[#161616] hover:bg-[#F2F2F2] dark:hover:bg-[#1E1E1E] transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {member.avatar_url && !member.avatar_url.startsWith('preset:') ? (
                              <img
                                src={member.avatar_url}
                                alt={member.display_name}
                                className="w-9 h-9 rounded-full object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] text-xs font-semibold flex items-center justify-center shrink-0">
                                {member.display_name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                                {member.display_name}
                              </div>
                              <div className="text-[11px] text-neutral-400 truncate">
                                @{member.handle}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleInviteMember(member.id)}
                            className={`min-h-[32px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                              isInvited
                                ? 'bg-[#FEF9C3] dark:bg-[#2A2410] border border-[#FACC15] text-[#111111] dark:text-[#FDE68A]'
                                : 'bg-white hover:bg-neutral-100 dark:bg-[#242424] dark:hover:bg-[#2C2C2C] text-[#111111] dark:text-[#F5F5F5] border border-black/10 dark:border-white/10'
                            }`}
                          >
                            {isInvited ? (
                              <>
                                <Check className="w-3 h-3 text-[#CA8A04] dark:text-[#FACC15]" />
                                <span>Đã mời</span>
                              </>
                            ) : (
                              <>
                                <UserPlus className="w-3 h-3" />
                                <span>Mời</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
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
                <span>{submitting ? 'Đang tạo cộng đồng...' : 'Tạo cộng đồng ngay'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
