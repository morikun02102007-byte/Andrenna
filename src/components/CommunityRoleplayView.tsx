import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronLeft,
  Coffee,
  Crown,
  Flame,
  Heart,
  Image as ImageIcon,
  LogIn,
  MessageSquare,
  Moon,
  Music,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Swords,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  COMMUNITY_CATEGORIES,
  type CommunityCategoryId,
  type CommunityCircleMessage,
  type CustomCommunity,
  type Profile,
  type RoleplayCharacter,
} from '../types/andrenna';
import {
  appendCommunityCircleMessage,
  deleteCustomCommunity,
  loadCommunityCircleMessages,
  loadCustomCommunities,
} from '../lib/communityStore';
import {
  ROLEPLAY_UNIVERSES,
  deleteRoleplayCharacter,
  loadCommunitySeekingCharacters,
  loadMyCharacters,
  switchProfileToCharacter,
} from '../lib/roleplayStore';
import { useLanguage } from '../lib/i18n';
import { translateComfortTag } from '../lib/i18nPages';
import { MinimalArt } from './MinimalArt';
import { CreateCommunityModal } from './CreateCommunityModal';
import { CreateCharacterModal } from './CreateCharacterModal';

interface CommunityRoleplayViewProps {
  currentUser: Profile;
  communityProfiles: Profile[];
  searchQuery: string;
  onStartChatWithMember: (partnerId: string, reason: string) => Promise<void>;
  onSwitchToCharacterProfile?: (profile: Profile) => Promise<void> | void;
}

const CIRCLE_ARTS = [0, 2, 1, 3] as const;

const DEFAULT_CIRCLE_CATEGORIES: Record<string, CommunityCategoryId> = {
  'Ưu tiên nhắn tin': 'quiet',
  'Thân thiện Khiếm thính': 'identity',
  'LGBTQ+': 'identity',
  'Cú đêm': 'night_chill',
};

const PRESET_COVER_MAP: Record<string, string> = {
  'cover-yellow': 'linear-gradient(135deg, #FEF08A 0%, #FACC15 60%, #EAB308 100%)',
  'cover-dark': 'linear-gradient(135deg, #262626 0%, #111111 60%, #000000 100%)',
  'cover-calm': 'linear-gradient(135deg, #E2E8F0 0%, #CBD5E1 50%, #94A3B8 100%)',
  'cover-sunset': 'linear-gradient(135deg, #FED7AA 0%, #FDBA74 50%, #FB923C 100%)',
  'cover-night': 'linear-gradient(135deg, #1E1B4B 0%, #312E81 50%, #1E293B 100%)',
  'cover-aurora': 'linear-gradient(135deg, #CCFBF1 0%, #99F6E4 50%, #5EEAD4 100%)',
  'cover-cyber': 'linear-gradient(135deg, #18181B 0%, #0369A1 50%, #0284C7 100%)',
  'cover-ancient': 'linear-gradient(135deg, #451A03 0%, #78350F 50%, #B45309 100%)',
};

function resolveCoverBackground(coverUrl?: string): React.CSSProperties {
  if (!coverUrl) {
    return {
      background: 'linear-gradient(135deg, #F5F5F5 0%, #E5E5E5 100%)',
    };
  }
  if (coverUrl.startsWith('data:image/') || coverUrl.startsWith('http')) {
    return {
      backgroundImage: `url(${coverUrl})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  }
  if (coverUrl.startsWith('preset:')) {
    const key = coverUrl.replace(/^preset:/, '');
    const gradient = PRESET_COVER_MAP[key] || PRESET_COVER_MAP['cover-yellow'];
    return { background: gradient };
  }
  if (coverUrl.startsWith('linear-gradient')) {
    return { background: coverUrl };
  }
  return { background: PRESET_COVER_MAP['cover-yellow'] };
}

function CommunityAvatarBadge({
  avatarUrl,
  title,
  sizeClass = 'w-10 h-10',
}: {
  avatarUrl?: string;
  title: string;
  sizeClass?: string;
}) {
  if (avatarUrl && (avatarUrl.startsWith('data:image/') || avatarUrl.startsWith('http'))) {
    return (
      <img
        src={avatarUrl}
        alt={title}
        className={`${sizeClass} rounded-2xl object-cover shrink-0 shadow-sm`}
      />
    );
  }

  const presetId = avatarUrl?.startsWith('preset:')
    ? avatarUrl.replace(/^preset:/, '')
    : 'sparkles';

  let IconComponent = Sparkles;
  let bg = '#111111';
  let fg = '#FACC15';

  if (presetId === 'book') {
    IconComponent = BookOpen;
    bg = '#111111';
    fg = '#FACC15';
  } else if (presetId === 'coffee') {
    IconComponent = Coffee;
    bg = '#FACC15';
    fg = '#111111';
  } else if (presetId === 'moon') {
    IconComponent = Moon;
    bg = '#1E293B';
    fg = '#F8FAFC';
  } else if (presetId === 'flame') {
    IconComponent = Flame;
    bg = '#EA580C';
    fg = '#FFFFFF';
  } else if (presetId === 'music') {
    IconComponent = Music;
    bg = '#0F172A';
    fg = '#38BDF8';
  } else if (presetId === 'heart') {
    IconComponent = Heart;
    bg = '#BE185D';
    fg = '#FDF2F8';
  } else if (presetId === 'users') {
    IconComponent = Users;
    bg = '#14532D';
    fg = '#DCFCE7';
  } else if (presetId === 'wand') {
    IconComponent = Wand2;
    bg = '#1E1B4B';
    fg = '#C7D2FE';
  } else if (presetId === 'swords') {
    IconComponent = Swords;
    bg = '#881337';
    fg = '#FECDD3';
  } else if (presetId === 'crown') {
    IconComponent = Crown;
    bg = '#78350F';
    fg = '#FDE68A';
  }

  return (
    <div
      className={`${sizeClass} rounded-2xl flex items-center justify-center shrink-0 shadow-sm`}
      style={{ backgroundColor: bg, color: fg }}
    >
      <IconComponent className="w-5 h-5" />
    </div>
  );
}

export const CommunityRoleplayView: React.FC<CommunityRoleplayViewProps> = ({
  currentUser,
  communityProfiles,
  searchQuery,
  onStartChatWithMember,
  onSwitchToCharacterProfile,
}) => {
  const { language, pages } = useLanguage();
  const cm = pages.community;

  const [subMode, setSubMode] = useState<'community' | 'roleplay'>('community');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [selectedCircleTag, setSelectedCircleTag] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  // Custom communities & active detail circle
  const [customCommunities, setCustomCommunities] = useState<CustomCommunity[]>(() =>
    loadCustomCommunities()
  );
  const [activeCustomCommunityId, setActiveCustomCommunityId] = useState<string | null>(
    null
  );
  const [circleMessages, setCircleMessages] = useState<CommunityCircleMessage[]>([]);
  const [circleDraftMsg, setCircleDraftMsg] = useState('');

  // 4-step Community Creator modal state
  const [createCommModalOpen, setCreateCommModalOpen] = useState(false);

  // Role-play Persona state
  const [rpSubTab, setRpSubTab] = useState<'my_characters' | 'find_partners'>('my_characters');
  const [myCharacters, setMyCharacters] = useState<RoleplayCharacter[]>(() =>
    loadMyCharacters(currentUser.id)
  );
  const [seekingCharacters, setSeekingCharacters] = useState<RoleplayCharacter[]>(() =>
    loadCommunitySeekingCharacters(currentUser.id)
  );
  const [selectedRpUniverse, setSelectedRpUniverse] = useState<string>('all');
  const [rpSearchQuery, setRpSearchQuery] = useState('');
  const [createCharModalOpen, setCreateCharModalOpen] = useState(false);
  const [switchFeedbackNote, setSwitchFeedbackNote] = useState<string | null>(null);
  const [switchingCharId, setSwitchingCharId] = useState<string | null>(null);

  const activeCustomCommunity = useMemo(
    () => customCommunities.find((c) => c.id === activeCustomCommunityId) || null,
    [customCommunities, activeCustomCommunityId]
  );

  const refreshCharacters = () => {
    setMyCharacters(loadMyCharacters(currentUser.id));
    setSeekingCharacters(loadCommunitySeekingCharacters(currentUser.id));
  };

  useEffect(() => {
    refreshCharacters();
  }, [currentUser.id]);

  useEffect(() => {
    if (!activeCustomCommunityId) {
      setCircleMessages([]);
      return;
    }
    setCircleMessages(loadCommunityCircleMessages(activeCustomCommunityId));
    setCircleDraftMsg('');
  }, [activeCustomCommunityId]);

  // Extract custom categories
  const customCategoryOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ id: string; label: string }> = [];
    customCommunities.forEach((c) => {
      if (c.category === 'custom' || c.custom_category_name) {
        const label = (c.custom_category_name || c.category_label || '').trim();
        if (label && !seen.has(label)) {
          seen.add(label);
          list.push({ id: `custom_${label}`, label });
        }
      }
    });
    return list;
  }, [customCommunities]);

  const visibleCustomCommunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customCommunities.filter((c) => {
      if (selectedCategoryFilter !== 'all') {
        if (selectedCategoryFilter.startsWith('custom_')) {
          const customName = selectedCategoryFilter.replace(/^custom_/, '');
          if ((c.custom_category_name || c.category_label) !== customName) return false;
        } else if (c.category !== selectedCategoryFilter) {
          return false;
        }
      }
      if (!q) return true;
      return [c.title, c.note, c.category_label, c.tag, (c.rules || []).join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [customCommunities, selectedCategoryFilter, searchQuery]);

  const visibleDefaultCircles = useMemo(() => {
    if (selectedCategoryFilter === 'all') return cm.circles;
    if (selectedCategoryFilter.startsWith('custom_')) return [];
    return cm.circles.filter(
      (circle) => DEFAULT_CIRCLE_CATEGORIES[circle.tag] === selectedCategoryFilter
    );
  }, [cm.circles, selectedCategoryFilter]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return communityProfiles.filter((p) => {
      if (selectedCircleTag && !p.comfort_tags.includes(selectedCircleTag)) {
        return false;
      }
      if (!q) return true;
      return [p.display_name, p.handle, p.bio, p.comfort_tags.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [communityProfiles, selectedCircleTag, searchQuery]);

  // Filtered community seeking characters
  const visibleSeekingCharacters = useMemo(() => {
    const q = rpSearchQuery.trim().toLowerCase();
    return seekingCharacters.filter((c) => {
      if (selectedRpUniverse !== 'all' && c.universe !== selectedRpUniverse) {
        return false;
      }
      if (!q) return true;
      return [
        c.display_name,
        c.handle,
        c.nickname || '',
        c.universe,
        c.bio,
        c.catchphrase || '',
        c.traits.join(' '),
        c.comfort_tags.join(' '),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [seekingCharacters, selectedRpUniverse, rpSearchQuery]);

  const handleCreatedCommunity = (newComm: CustomCommunity) => {
    setCustomCommunities((prev) => [newComm, ...prev]);
    setSelectedCategoryFilter('all');
    setSelectedCircleTag(newComm.tag);
    setActiveCustomCommunityId(newComm.id);
  };

  const handleDeleteCustomCommunity = (communityId: string) => {
    const next = deleteCustomCommunity(communityId, currentUser.id);
    setCustomCommunities(next);
    if (activeCustomCommunityId === communityId) {
      setActiveCustomCommunityId(null);
      setSelectedCircleTag(null);
    }
  };

  const handleSendCircleMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomCommunity || !circleDraftMsg.trim()) return;
    const updated = appendCommunityCircleMessage(
      activeCustomCommunity.id,
      currentUser,
      circleDraftMsg
    );
    setCircleMessages(updated);
    setCircleDraftMsg('');
  };

  // Switch workspace login to character persona
  const handleSwitchToCharacter = async (char: RoleplayCharacter) => {
    if (switchingCharId) return;
    setSwitchingCharId(char.id);
    try {
      const switchedProfile = await switchProfileToCharacter(char);
      if (onSwitchToCharacterProfile) {
        await onSwitchToCharacterProfile(switchedProfile);
      }
      setSwitchFeedbackNote(
        `Đã chuyển đăng nhập sang nhân vật "${char.display_name}". Bạn đang sử dụng toàn bộ tính năng của app dưới danh nghĩa nhân vật này.`
      );
      setTimeout(() => setSwitchFeedbackNote(null), 5000);
    } finally {
      setSwitchingCharId(null);
    }
  };

  const handleDeleteCharacter = (charId: string) => {
    deleteRoleplayCharacter(charId, currentUser.id);
    refreshCharacters();
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-7">
      {/* Sub-mode Switcher + Top Action CTAs */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setSubMode('community')}
            className={`text-lg font-display font-semibold pb-1 transition-colors cursor-pointer ${
              subMode === 'community'
                ? 'text-[#111111] dark:text-[#F5F5F5] underline underline-offset-8 decoration-2'
                : 'text-neutral-400 dark:text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            {cm.tabCommunity}
          </button>
          <button
            type="button"
            onClick={() => setSubMode('roleplay')}
            className={`text-lg font-display font-semibold pb-1 transition-colors cursor-pointer ${
              subMode === 'roleplay'
                ? 'text-[#111111] dark:text-[#F5F5F5] underline underline-offset-8 decoration-2'
                : 'text-neutral-400 dark:text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            Không gian Nhập vai (Role-play)
          </button>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {subMode === 'community' && selectedCircleTag && (
            <button
              type="button"
              onClick={() => {
                setSelectedCircleTag(null);
                setActiveCustomCommunityId(null);
              }}
              className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
            >
              {cm.filteringPrefix} {translateComfortTag(selectedCircleTag, language)} ·{' '}
              {cm.viewAll}
            </button>
          )}

          {subMode === 'community' && (
            <button
              type="button"
              onClick={() => setCreateCommModalOpen(true)}
              className="min-h-[40px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo cộng đồng</span>
            </button>
          )}

          {subMode === 'roleplay' && (
            <button
              type="button"
              onClick={() => setCreateCharModalOpen(true)}
              className="min-h-[40px] px-4 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo nhân vật mới</span>
            </button>
          )}
        </div>
      </div>

      {/* Switch Feedback Toast Banner */}
      {switchFeedbackNote && (
        <div className="rounded-2xl bg-[#FEF9C3] dark:bg-[#2A2410] border border-[#FACC15]/80 p-4 flex items-center justify-between gap-3 text-xs text-[#111111] dark:text-[#FDE68A] shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <Check className="w-4 h-4 text-[#CA8A04] dark:text-[#FACC15] shrink-0" />
            <span>{switchFeedbackNote}</span>
          </div>
          <button
            type="button"
            onClick={() => setSwitchFeedbackNote(null)}
            className="w-6 h-6 rounded-full hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* SUBMODE 1: COMMUNITY CIRCLES VIEW */}
      {subMode === 'community' ? (
        <div className="space-y-8">
          {/* Category Filter Strip */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategoryFilter('all')}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                selectedCategoryFilter === 'all'
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
              }`}
            >
              Tất cả danh mục
            </button>
            {COMMUNITY_CATEGORIES.map((cat) => {
              const active = selectedCategoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setSelectedCategoryFilter(active ? 'all' : cat.id)
                  }
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
            {customCategoryOptions.map((ccat) => {
              const active = selectedCategoryFilter === ccat.id;
              return (
                <button
                  key={ccat.id}
                  type="button"
                  onClick={() =>
                    setSelectedCategoryFilter(active ? 'all' : ccat.id)
                  }
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#FEF9C3]/80 hover:bg-[#FEF9C3] dark:bg-[#2A2410]/80 dark:hover:bg-[#2A2410] text-[#111111] dark:text-[#FDE68A] border border-[#FACC15]/60'
                  }`}
                >
                  ✦ {ccat.label}
                </button>
              );
            })}
          </div>

          {/* Active User-Created Community Circle Detail Panel */}
          {activeCustomCommunity && (
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] overflow-hidden border border-black/5 dark:border-white/5 space-y-0">
              <div
                className="h-32 sm:h-36 w-full relative transition-all"
                style={resolveCoverBackground(activeCustomCommunity.cover_url)}
              >
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-xs text-xs font-medium text-white">
                    {activeCustomCommunity.category_label}
                  </span>
                  {activeCustomCommunity.created_by === currentUser.id && (
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteCustomCommunity(activeCustomCommunity.id)
                      }
                      aria-label="Xóa cộng đồng này"
                      className="w-8 h-8 rounded-full bg-black/50 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveCustomCommunityId(null)}
                    aria-label="Đóng chi tiết cộng đồng"
                    className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-7 space-y-5 -mt-10">
                <div className="flex items-end justify-between gap-4 flex-wrap">
                  <div className="flex items-end gap-3.5 min-w-0">
                    <div className="p-1 rounded-2xl bg-white dark:bg-[#161616] shadow-sm">
                      <CommunityAvatarBadge
                        avatarUrl={activeCustomCommunity.avatar_url}
                        title={activeCustomCommunity.title}
                        sizeClass="w-16 h-16 sm:w-18 sm:h-18"
                      />
                    </div>
                    <div className="space-y-0.5 pb-1 min-w-0">
                      <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                        {activeCustomCommunity.title}
                      </h2>
                      <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                        <span>{activeCustomCommunity.tag}</span>
                        <span>·</span>
                        <span>Tạo bởi @{activeCustomCommunity.creator_handle}</span>
                        <span>·</span>
                        <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                          {activeCustomCommunity.member_count || 1} thành viên
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {activeCustomCommunity.note}
                </p>

                <div className="space-y-2 pt-1">
                  <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                    Quy tắc cộng đồng
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeCustomCommunity.rules.map((rule, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-white dark:bg-[#202020] px-4 py-3 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed"
                      >
                        <span className="font-medium text-[#111111] dark:text-[#F5F5F5] mr-1.5">
                          0{idx + 1}.
                        </span>
                        {rule}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#202020] p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#111111] dark:text-[#F5F5F5]">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Góc nhắn tin chậm của cộng đồng</span>
                    </div>
                    <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
                      Không gian an toàn · Phản hồi tự nhiên
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] px-4 py-3 text-xs text-neutral-600 dark:text-neutral-300">
                    <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                      Gợi ý mở lời:{' '}
                    </span>
                    {activeCustomCommunity.starter_prompt}
                  </div>

                  {circleMessages.length > 0 && (
                    <div className="space-y-2.5 max-h-56 overflow-y-auto calm-scroll pr-1">
                      {circleMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className="rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] px-4 py-2.5 space-y-1"
                        >
                          <div className="flex items-center justify-between text-[11px] text-neutral-400 dark:text-neutral-500">
                            <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                              {msg.sender_name} (@{msg.sender_handle})
                            </span>
                            <span>
                              {new Date(msg.created_at).toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
                            {msg.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleSendCircleMessage} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={circleDraftMsg}
                      onChange={(e) => setCircleDraftMsg(e.target.value)}
                      placeholder="Gửi vài dòng chào cộng đồng này..."
                      className="flex-1 min-h-[42px] rounded-full bg-[#F4F4F4] dark:bg-[#161616] px-4 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!circleDraftMsg.trim()}
                      aria-label="Gửi tin nhắn vào cộng đồng"
                      className="w-10 h-10 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] flex items-center justify-center disabled:opacity-30 shrink-0 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Circles Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleCustomCommunities.map((comm) => {
              const active = activeCustomCommunityId === comm.id;
              const hasCustomCoverOrAvatar = Boolean(comm.cover_url || comm.avatar_url);

              if (hasCustomCoverOrAvatar) {
                return (
                  <div
                    key={comm.id}
                    onClick={() => {
                      const nextActive = active ? null : comm.id;
                      setActiveCustomCommunityId(nextActive);
                      setSelectedCircleTag(nextActive ? comm.tag : null);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const nextActive = active ? null : comm.id;
                        setActiveCustomCommunityId(nextActive);
                        setSelectedCircleTag(nextActive ? comm.tag : null);
                      }
                    }}
                    className={`text-left rounded-3xl overflow-hidden transition-all cursor-pointer flex flex-col justify-between border ${
                      active
                        ? 'border-[#111111] dark:border-[#F5F5F5] ring-2 ring-[#111111] dark:ring-[#F5F5F5] shadow-md'
                        : 'border-black/5 dark:border-white/5 hover:border-black/15 dark:hover:border-white/20'
                    } bg-[#F7F7F7] dark:bg-[#161616]`}
                  >
                    <div
                      className="h-28 w-full relative transition-all"
                      style={resolveCoverBackground(comm.cover_url)}
                    >
                      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-[10px] font-medium text-white truncate max-w-[140px]">
                        {comm.category_label}
                      </div>
                    </div>

                    <div className="p-4 pt-0 -mt-6 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="p-1 rounded-2xl bg-white dark:bg-[#161616] w-fit shadow-xs">
                          <CommunityAvatarBadge
                            avatarUrl={comm.avatar_url}
                            title={comm.title}
                            sizeClass="w-12 h-12"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5] line-clamp-1">
                            {comm.title}
                          </div>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                            {comm.note}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 flex items-center justify-between text-[11px] text-neutral-400 border-t border-black/5 dark:border-white/5">
                        <span className="truncate">{comm.tag}</span>
                        <span className="font-medium text-[#111111] dark:text-[#F5F5F5] shrink-0">
                          {comm.member_count || 1} thành viên
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={comm.id}
                  onClick={() => {
                    const nextActive = active ? null : comm.id;
                    setActiveCustomCommunityId(nextActive);
                    setSelectedCircleTag(nextActive ? comm.tag : null);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const nextActive = active ? null : comm.id;
                      setActiveCustomCommunityId(nextActive);
                      setSelectedCircleTag(nextActive ? comm.tag : null);
                    }
                  }}
                  className={`text-left rounded-3xl p-5 space-y-3 transition-colors cursor-pointer relative ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <div className="overflow-hidden rounded-2xl">
                    <MinimalArt variant={comm.art_variant} />
                  </div>
                  <div
                    className={`text-[11px] font-medium ${
                      active
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-400 dark:text-neutral-500'
                    }`}
                  >
                    {comm.category_label} · {comm.member_count || 1} thành viên
                  </div>
                  <div className="font-display text-base font-semibold">
                    {comm.title}
                  </div>
                  <p
                    className={`text-xs leading-relaxed ${
                      active
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {comm.note}
                  </p>
                </div>
              );
            })}

            {visibleDefaultCircles.map((circle, idx) => {
              const active =
                !activeCustomCommunityId && selectedCircleTag === circle.tag;
              const art = CIRCLE_ARTS[idx % CIRCLE_ARTS.length];
              return (
                <button
                  key={circle.tag}
                  type="button"
                  onClick={() => {
                    setActiveCustomCommunityId(null);
                    setSelectedCircleTag(active ? null : circle.tag);
                  }}
                  className={`text-left rounded-3xl p-5 space-y-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <div className="overflow-hidden rounded-2xl">
                    <MinimalArt variant={art} />
                  </div>
                  <div className="font-display text-base font-semibold">
                    {circle.title}
                  </div>
                  <p
                    className={`text-xs leading-relaxed ${
                      active
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {circle.note}
                  </p>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setCreateCommModalOpen(true)}
              className="text-left rounded-3xl border border-dashed border-black/15 dark:border-white/15 hover:border-black/40 dark:hover:border-white/40 bg-transparent hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50 p-5 flex flex-col justify-between gap-4 transition-all cursor-pointer min-h-[220px]"
            >
              <div className="w-10 h-10 rounded-full bg-[#111111] dark:bg-[#F5F5F5] flex items-center justify-center text-white dark:text-[#111111] shadow-xs">
                <Plus className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <div className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Tạo cộng đồng mới
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Thiết lập 4 bước: Tên & danh mục riêng, avatar & ảnh bìa, đặt quy tắc và mời thành viên.
                </p>
              </div>
            </button>
          </div>

          {/* Members Masonry */}
          {filteredMembers.length === 0 ? (
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-8 max-w-lg space-y-4">
              <div className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                {cm.emptyMembersTitle}
              </div>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                {cm.emptyMembersDesc}
              </p>
            </div>
          ) : (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-5">
              {filteredMembers.map((member) => (
                <div
                  key={member.id}
                  className="break-inside-avoid mb-5 rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-3.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      {member.display_name}
                    </h3>
                    <span className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                      {member.completed_connections} {cm.sessionsUnit}
                    </span>
                  </div>

                  <div className="text-xs text-neutral-400 dark:text-neutral-500">
                    @{member.handle}
                  </div>

                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {member.bio || cm.bioFallback}
                  </p>

                  {member.comfort_tags.length > 0 && (
                    <div className="text-xs text-neutral-400 dark:text-neutral-500">
                      {member.comfort_tags
                        .map((tg) => translateComfortTag(tg, language))
                        .join(' · ')}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={startingId === member.id}
                    onClick={async () => {
                      setStartingId(member.id);
                      try {
                        await onStartChatWithMember(
                          member.id,
                          cm.connectReason
                        );
                      } finally {
                        setStartingId(null);
                      }
                    }}
                    className="mt-1 min-h-[42px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {startingId === member.id ? cm.opening : cm.chat1on1}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* SUBMODE 2: REDESIGNED ROLE-PLAY HUB */
        <div className="space-y-6">
          {/* Role-play Sub-tabs & Summary Bar */}
          <div className="flex items-center justify-between gap-4 flex-wrap pb-1 border-b border-black/5 dark:border-white/5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRpSubTab('my_characters')}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  rpSubTab === 'my_characters'
                    ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                    : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300'
                }`}
              >
                Nhân vật của tôi ({myCharacters.length})
              </button>
              <button
                type="button"
                onClick={() => setRpSubTab('find_partners')}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  rpSubTab === 'find_partners'
                    ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                    : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300'
                }`}
              >
                Tìm bạn Role-play ({seekingCharacters.length})
              </button>
            </div>

            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Đang hoạt động: <span className="font-semibold text-[#111111] dark:text-[#F5F5F5]">@{currentUser.handle}</span>
            </div>
          </div>

          {/* TAB 1: MY ROLEPLAY CHARACTERS */}
          {rpSubTab === 'my_characters' && (
            <div className="space-y-6">
              {myCharacters.length === 0 ? (
                <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-8 sm:p-10 text-center max-w-xl mx-auto space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-full bg-[#FEF9C3] dark:bg-[#2A2410] flex items-center justify-center text-[#CA8A04] dark:text-[#FACC15]">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      Bạn chưa tạo nhân vật nhập vai nào
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                      Thiết lập nhân vật qua 4 bước: đặt tên, biệt danh, chọn vũ trụ, trang bị ngoại hình và chuyển đăng nhập sang hồ sơ nhân vật để khám phá toàn bộ ứng dụng.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreateCharModalOpen(true)}
                    className="min-h-[44px] px-6 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tạo nhân vật đầu tiên</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {myCharacters.map((char) => {
                    const isCurrentActive = currentUser.id === char.id;
                    return (
                      <div
                        key={char.id}
                        className={`rounded-3xl overflow-hidden border bg-[#F8F8F8] dark:bg-[#151515] transition-all flex flex-col justify-between ${
                          isCurrentActive
                            ? 'border-[#FACC15] ring-2 ring-[#FACC15]/60 shadow-md'
                            : 'border-black/5 dark:border-white/5 hover:border-black/15'
                        }`}
                      >
                        {/* Cover Banner */}
                        <div
                          className="h-28 w-full relative transition-all"
                          style={resolveCoverBackground(char.cover_url)}
                        >
                          <div className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-[10px] font-semibold text-white">
                            {char.universe}
                          </div>
                          {isCurrentActive && (
                            <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#111111] text-[10px] font-bold inline-flex items-center gap-1 shadow-xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#111111]" />
                              <span>Đang đăng nhập</span>
                            </div>
                          )}
                        </div>

                        {/* Card Body */}
                        <div className="p-5 pt-0 -mt-6 space-y-3.5 flex-1 flex flex-col justify-between">
                          <div className="space-y-3">
                            <div className="p-1 rounded-2xl bg-white dark:bg-[#151515] w-fit shadow-xs">
                              <CommunityAvatarBadge
                                avatarUrl={char.avatar_url}
                                title={char.display_name}
                                sizeClass="w-13 h-13"
                              />
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <h4 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                                  {char.display_name}
                                </h4>
                                <span className="text-[11px] text-neutral-400 font-mono">
                                  @{char.handle}
                                </span>
                              </div>
                              {char.nickname && (
                                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                                  {char.nickname} · {char.gender}
                                </div>
                              )}
                              <p className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 leading-relaxed pt-0.5">
                                {char.bio}
                              </p>
                            </div>

                            {/* Traits */}
                            {char.traits && char.traits.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {char.traits.slice(0, 3).map((t, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 rounded-md bg-black/5 dark:bg-white/5 text-[10px] text-neutral-600 dark:text-neutral-400"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Catchphrase */}
                            {char.catchphrase && (
                              <div className="p-2.5 rounded-xl bg-white/70 dark:bg-black/20 text-[11px] text-neutral-600 dark:text-neutral-400 italic line-clamp-2">
                                “{char.catchphrase}”
                              </div>
                            )}
                          </div>

                          {/* Action Buttons */}
                          <div className="pt-3 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-2">
                            {isCurrentActive ? (
                              <div className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Hồ sơ hiện tại của bạn</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={switchingCharId === char.id}
                                onClick={() => handleSwitchToCharacter(char)}
                                className="flex-1 min-h-[38px] px-3.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <ArrowLeftRight className="w-3.5 h-3.5" />
                                <span>
                                  {switchingCharId === char.id
                                    ? 'Đang chuyển...'
                                    : 'Chuyển sang nhân vật này'}
                                </span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleDeleteCharacter(char.id)}
                              aria-label="Xóa nhân vật này"
                              className="w-9 h-9 rounded-full hover:bg-red-50 dark:hover:bg-red-950/40 text-neutral-400 hover:text-red-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Card "+ Tạo nhân vật mới" */}
                  <button
                    type="button"
                    onClick={() => setCreateCharModalOpen(true)}
                    className="text-left rounded-3xl border border-dashed border-black/15 dark:border-white/15 hover:border-black/40 dark:hover:border-white/40 bg-transparent hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50 p-6 flex flex-col justify-between gap-4 transition-all cursor-pointer min-h-[260px]"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#FACC15] text-[#111111] flex items-center justify-center shadow-xs">
                      <Plus className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                        Tạo thêm nhân vật nhập vai
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                        Thiết lập một persona mới với vũ trụ riêng biệt và đổi vai bất cứ lúc nào.
                      </p>
                    </div>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: FIND ROLEPLAY PARTNERS */}
          {rpSubTab === 'find_partners' && (
            <div className="space-y-6">
              {/* Universe Filter & Search Bar */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  <button
                    type="button"
                    onClick={() => setSelectedRpUniverse('all')}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      selectedRpUniverse === 'all'
                        ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                        : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300'
                    }`}
                  >
                    Tất cả vũ trụ
                  </button>
                  {ROLEPLAY_UNIVERSES.map((uni) => {
                    const active = selectedRpUniverse === uni;
                    return (
                      <button
                        key={uni}
                        type="button"
                        onClick={() => setSelectedRpUniverse(active ? 'all' : uni)}
                        className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                            : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300'
                        }`}
                      >
                        {uni}
                      </button>
                    );
                  })}
                </div>

                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 absolute left-4 text-neutral-400" />
                  <input
                    type="text"
                    value={rpSearchQuery}
                    onChange={(e) => setRpSearchQuery(e.target.value)}
                    placeholder="Tìm theo tên nhân vật, handle, bối cảnh vũ trụ, kỹ năng..."
                    className="w-full min-h-[44px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1A1A1A] pl-10 pr-4 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Characters Grid */}
              {visibleSeekingCharacters.length === 0 ? (
                <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-8 text-center max-w-md mx-auto space-y-2">
                  <div className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Không tìm thấy bạn Role-play nào
                  </div>
                  <p className="text-xs text-neutral-500">
                    Hãy thử chọn danh mục vũ trụ khác hoặc tạo nhân vật riêng để bắt đầu.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {visibleSeekingCharacters.map((char) => (
                    <div
                      key={char.id}
                      className="rounded-3xl overflow-hidden border border-black/5 dark:border-white/5 bg-[#F8F8F8] dark:bg-[#151515] transition-all flex flex-col justify-between hover:border-black/20"
                    >
                      <div
                        className="h-28 w-full relative transition-all"
                        style={resolveCoverBackground(char.cover_url)}
                      >
                        <div className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-[10px] font-semibold text-white">
                          {char.universe}
                        </div>
                      </div>

                      <div className="p-5 pt-0 -mt-6 space-y-3.5 flex-1 flex flex-col justify-between">
                        <div className="space-y-3">
                          <div className="p-1 rounded-2xl bg-white dark:bg-[#151515] w-fit shadow-xs">
                            <CommunityAvatarBadge
                              avatarUrl={char.avatar_url}
                              title={char.display_name}
                              sizeClass="w-13 h-13"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <h4 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                                {char.display_name}
                              </h4>
                              <span className="text-[11px] text-neutral-400 font-mono">
                                @{char.handle}
                              </span>
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                              {char.nickname ? `${char.nickname} · ` : ''}{char.gender} · {char.age}
                            </div>
                            <p className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 leading-relaxed pt-0.5">
                              {char.bio}
                            </p>
                          </div>

                          {/* Traits */}
                          {char.traits && char.traits.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {char.traits.slice(0, 3).map((t, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded-md bg-black/5 dark:bg-white/5 text-[10px] text-neutral-600 dark:text-neutral-400"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Catchphrase */}
                          {char.catchphrase && (
                            <div className="p-2.5 rounded-xl bg-white/70 dark:bg-black/20 text-[11px] text-neutral-600 dark:text-neutral-400 italic line-clamp-2">
                              “{char.catchphrase}”
                            </div>
                          )}

                          {/* Boundaries */}
                          {char.boundaries && (
                            <div className="text-[10px] text-neutral-400 dark:text-neutral-500 line-clamp-1">
                              Lưu ý OOC: {char.boundaries}
                            </div>
                          )}
                        </div>

                        {/* Action CTA: 1-on-1 Roleplay Chat */}
                        <div className="pt-3 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={startingId === char.id}
                            onClick={async () => {
                              setStartingId(char.id);
                              try {
                                await onStartChatWithMember(
                                  char.id,
                                  `Kết nối nhập vai trong vũ trụ ${char.universe}`
                                );
                              } finally {
                                setStartingId(null);
                              }
                            }}
                            className="w-full min-h-[38px] px-4 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>
                              {startingId === char.id ? 'Đang kết nối...' : 'Nhắn tin nhập vai 1-1'}
                            </span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4-STEP COMMUNITY CREATOR MODAL */}
      <CreateCommunityModal
        open={createCommModalOpen}
        currentUser={currentUser}
        communityProfiles={communityProfiles}
        onClose={() => setCreateCommModalOpen(false)}
        onCreated={handleCreatedCommunity}
      />

      {/* 4-STEP ROLEPLAY CHARACTER CREATOR MODAL */}
      <CreateCharacterModal
        open={createCharModalOpen}
        currentUser={currentUser}
        onClose={() => setCreateCharModalOpen(false)}
        onCharacterCreated={(char, switched) => {
          refreshCharacters();
          if (switched && onSwitchToCharacterProfile) {
            onSwitchToCharacterProfile(switched);
          }
          setSwitchFeedbackNote(
            `Đã tạo nhân vật "${char.display_name}". Bạn đang sử dụng toàn bộ tính năng của app dưới danh nghĩa nhân vật này.`
          );
          setTimeout(() => setSwitchFeedbackNote(null), 5000);
        }}
      />
    </div>
  );
};
