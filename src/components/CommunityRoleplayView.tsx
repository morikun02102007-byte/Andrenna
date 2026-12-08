import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ChevronLeft, Send, Users } from 'lucide-react';
import type { Profile } from '../types/andrenna';
import { MinimalArt } from './MinimalArt';

interface CommunityRoleplayViewProps {
  currentUser: Profile;
  communityProfiles: Profile[];
  searchQuery: string;
  onStartChatWithMember: (partnerId: string, reason: string) => Promise<void>;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

const COMMUNITY_CIRCLES = [
  {
    title: 'Không gian ưu tiên chữ',
    tag: 'Ưu tiên nhắn tin',
    note: 'Góc nhỏ không gọi thoại hay video, nơi câu chữ được lắng nghe trọn vẹn.',
    art: 0 as const,
  },
  {
    title: 'Thân thiện Khiếm thính',
    tag: 'Thân thiện Khiếm thính',
    note: 'Giao tiếp hoàn toàn bằng văn bản, rõ ràng, bình đẳng và dịu nhẹ.',
    art: 2 as const,
  },
  {
    title: 'Góc an toàn LGBTQ+',
    tag: 'LGBTQ+',
    note: 'Thoải mái là chính mình mà không cần giải thích hay phòng thủ.',
    art: 1 as const,
  },
  {
    title: 'Cú đêm đồng hành',
    tag: 'Cú đêm',
    note: 'Những tin nhắn check-in nhẹ nhàng lúc khuya khi đọc sách hay làm việc.',
    art: 3 as const,
  },
];

const ROLEPLAY_SCENARIOS = [
  {
    id: 'boundary',
    title: 'Từ chối khéo khi hết pin xã hội',
    subtitle: 'Tập nói lời từ chối nhẹ nhàng mà không thấy áy náy.',
    starter:
      'Hãy cùng tập thử nhé. Tưởng tượng mình là một người bạn rủ bạn đi ăn tối chỗ rất đông người, còn bạn đang mệt và muốn ở nhà nghỉ ngơi. Bạn sẽ nhắn từ chối thế nào?',
  },
  {
    id: 'hello',
    title: 'Mở lời làm quen qua tin nhắn',
    subtitle: 'Luyện cách bắt chuyện 1-1 tự nhiên mà không cần nghĩ quá nhiều.',
    starter:
      'Mình thử chậm rãi nhé. Giả sử tụi mình vừa kết nối vì cùng thích trà ấm và đọc sách khuya. Bạn thử nhắn một câu chào đầu tiên bất kỳ xem sao.',
  },
  {
    id: 'feelings',
    title: 'Chia sẻ cảm xúc thật nhẹ nhàng',
    subtitle: 'Tập nói ra sự mệt mỏi hay lạc lõng bằng những câu chữ đơn giản.',
    starter:
      'Đây là không gian tập dượt an toàn. Giả sử mình là người bạn tin tưởng hỏi thăm: "Tuần này của bạn trôi qua ổn không?" — bạn cứ trả lời thật lòng nhất có thể nhé.',
  },
];

export const CommunityRoleplayView: React.FC<CommunityRoleplayViewProps> = ({
  currentUser,
  communityProfiles,
  searchQuery,
  onStartChatWithMember,
  onSeedDemo,
  seeding,
}) => {
  const [subMode, setSubMode] = useState<'community' | 'roleplay'>('community');
  const [selectedCircleTag, setSelectedCircleTag] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  // Role-play session state
  const [activeScenario, setActiveScenario] = useState<
    (typeof ROLEPLAY_SCENARIOS)[number] | null
  >(null);
  const [rpMessages, setRpMessages] = useState<
    Array<{ id: string; role: 'user' | 'assistant'; content: string }>
  >([]);
  const [rpDraft, setRpDraft] = useState('');
  const [rpLoading, setRpLoading] = useState(false);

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

  const handleOpenScenario = (scenario: (typeof ROLEPLAY_SCENARIOS)[number]) => {
    setActiveScenario(scenario);
    setRpMessages([
      {
        id: `rp-init-${scenario.id}`,
        role: 'assistant',
        content: scenario.starter,
      },
    ]);
    setRpDraft('');
  };

  const handleSendRoleplay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScenario || !rpDraft.trim() || rpLoading) return;
    const text = rpDraft.trim();
    setRpDraft('');

    const userEntry = {
      id: `rp-u-${Date.now()}`,
      role: 'user' as const,
      content: text,
    };
    const nextHistory = [...rpMessages, userEntry];
    setRpMessages(nextHistory);
    setRpLoading(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `[Tình huống Role-play bằng văn bản: "${activeScenario.title}"] Thành viên vừa nhắn: "${text}". Hãy phản hồi bằng tiếng Việt thật tự nhiên, dịu dàng, đóng vai người bạn hoặc người đồng hành kiên nhẫn trong 2-3 câu ngắn.`,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          profile: {
            display_name: currentUser.display_name,
            comfort_tags: currentUser.comfort_tags,
          },
          forceMatch: false,
        }),
      });
      const data = (await response.json()) as { reply?: string };
      setRpMessages((prev) => [
        ...prev,
        {
          id: `rp-a-${Date.now()}`,
          role: 'assistant',
          content:
            data.reply ||
            'Câu trả lời đó vừa rõ ràng lại vừa tinh tế. Bạn thấy cảm giác khi viết ra dòng vừa rồi thế nào?',
        },
      ]);
    } catch {
      setRpMessages((prev) => [
        ...prev,
        {
          id: `rp-e-${Date.now()}`,
          role: 'assistant',
          content:
            'Cảm ơn bạn đã thử tập tình huống này—cách bạn diễn đạt rất nhẹ nhàng và chân thành.',
        },
      ]);
    } finally {
      setRpLoading(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8">
      {/* Sub-mode Switcher */}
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
            Community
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
            Role-play
          </button>
        </div>

        {subMode === 'community' && selectedCircleTag && (
          <button
            type="button"
            onClick={() => setSelectedCircleTag(null)}
            className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
          >
            Đang lọc: {selectedCircleTag} · Xem tất cả
          </button>
        )}
      </div>

      {subMode === 'community' ? (
        <div className="space-y-10">
          {/* Quiet Circles Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {COMMUNITY_CIRCLES.map((circle) => {
              const active = selectedCircleTag === circle.tag;
              return (
                <button
                  key={circle.title}
                  type="button"
                  onClick={() =>
                    setSelectedCircleTag(active ? null : circle.tag)
                  }
                  className={`text-left rounded-3xl p-5 space-y-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <div className="overflow-hidden rounded-2xl">
                    <MinimalArt variant={circle.art} />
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
          </div>

          {/* Members Masonry */}
          {filteredMembers.length === 0 ? (
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-8 max-w-lg space-y-4">
              <div className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                Chưa có thành viên nào trong vòng tròn này
              </div>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Tạo 6 thành viên mẫu để xem các hồ sơ cộng đồng đa dạng và bắt đầu nhắn tin.
              </p>
              <button
                type="button"
                onClick={onSeedDemo}
                disabled={seeding}
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Users className="w-4 h-4" />
                <span>{seeding ? 'Đang tạo...' : 'Tạo 6 thành viên mẫu'}</span>
              </button>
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
                      {member.completed_connections} phiên
                    </span>
                  </div>

                  <div className="text-xs text-neutral-400 dark:text-neutral-500">
                    @{member.handle}
                  </div>

                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {member.bio || 'Thành viên yêu sự yên tĩnh và giao tiếp qua chữ.'}
                  </p>

                  {member.comfort_tags.length > 0 && (
                    <div className="text-xs text-neutral-400 dark:text-neutral-500">
                      {member.comfort_tags.join(' · ')}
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
                          'Kết nối từ vòng tròn Community.'
                        );
                      } finally {
                        setStartingId(null);
                      }
                    }}
                    className="mt-1 min-h-[42px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {startingId === member.id ? 'Đang mở...' : 'Nhắn 1-1'}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeScenario ? (
        /* Active Gentle Role-play Practice Canvas */
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveScenario(null)}
              aria-label="Quay lại danh sách kịch bản"
              className="w-10 h-10 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="text-xs text-neutral-400 dark:text-neutral-500">
                Role-play nhẹ nhàng
              </div>
              <h2 className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                {activeScenario.title}
              </h2>
            </div>
          </div>

          <div className="space-y-4">
            {rpMessages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-3xl px-5 py-3.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F6F6F6] text-[#111111] dark:bg-[#161616] dark:text-[#F5F5F5]'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {rpLoading && (
              <div className="flex justify-start">
                <div className="rounded-3xl bg-[#F6F6F6] dark:bg-[#161616] px-5 py-3.5 text-sm text-neutral-400 dark:text-neutral-500">
                  Đang phản hồi dịu dàng...
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSendRoleplay} className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={rpDraft}
              onChange={(e) => setRpDraft(e.target.value)}
              placeholder="Viết câu trả lời thử của bạn..."
              className="flex-1 min-h-[48px] rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-5 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#ECECEC] dark:focus:bg-[#242424]"
            />
            <button
              type="submit"
              disabled={rpLoading || !rpDraft.trim()}
              aria-label="Gửi câu trả lời Role-play"
              className="w-12 h-12 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] flex items-center justify-center disabled:opacity-30 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        /* Role-play Scenarios Masonry Grid */
        <div className="space-y-6">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-xl">
            Thực hành những cuộc trò chuyện thường ngày bằng chữ trong không gian riêng tư, không phán xét trước khi nhắn tin thật.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {ROLEPLAY_SCENARIOS.map((sc, idx) => (
              <div
                key={sc.id}
                onClick={() => handleOpenScenario(sc)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleOpenScenario(sc)}
                className="rounded-3xl bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] p-6 space-y-4 transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-2xl">
                    <MinimalArt variant={((idx + 1) % 4) as 0 | 1 | 2 | 3} />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    {sc.title}
                  </h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {sc.subtitle}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] pt-2">
                  <span>Bắt đầu tập thử</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
