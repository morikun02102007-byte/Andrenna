import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ChevronLeft, Send } from 'lucide-react';
import type { Profile } from '../types/andrenna';
import { MinimalArt } from './MinimalArt';
import { getOrCreateDifyUserId } from '../lib/difySettings';
import { useLanguage } from '../lib/i18n';
import { translateComfortTag } from '../lib/i18nPages';

interface CommunityRoleplayViewProps {
  currentUser: Profile;
  communityProfiles: Profile[];
  searchQuery: string;
  onStartChatWithMember: (partnerId: string, reason: string) => Promise<void>;
}

const CIRCLE_ARTS = [0, 2, 1, 3] as const;

export const CommunityRoleplayView: React.FC<CommunityRoleplayViewProps> = ({
  currentUser,
  communityProfiles,
  searchQuery,
  onStartChatWithMember,
}) => {
  const { language, pages } = useLanguage();
  const cm = pages.community;

  const [subMode, setSubMode] = useState<'community' | 'roleplay'>('community');
  const [selectedCircleTag, setSelectedCircleTag] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const activeScenario = useMemo(
    () => cm.scenarios.find((s) => s.id === activeScenarioId) || null,
    [cm.scenarios, activeScenarioId]
  );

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

  const handleOpenScenario = (scenario: (typeof cm.scenarios)[number]) => {
    setActiveScenarioId(scenario.id);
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
      const difyUser = getOrCreateDifyUserId(currentUser.id);
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: `[Role-play Scenario: "${activeScenario.title}"] User replied: "${text}". Respond naturally and kindly in ${cm.roleplayPromptLang} as a patient friend in 2-3 short sentences.`,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          profile: {
            display_name: currentUser.display_name,
            comfort_tags: currentUser.comfort_tags,
          },
          forceMatch: false,
          model: 'companion',
          user: difyUser,
          language,
        }),
      });
      const data = (await response.json()) as { reply?: string };
      setRpMessages((prev) => [
        ...prev,
        {
          id: `rp-a-${Date.now()}`,
          role: 'assistant',
          content: data.reply || cm.roleplayFallback1,
        },
      ]);
    } catch {
      setRpMessages((prev) => [
        ...prev,
        {
          id: `rp-e-${Date.now()}`,
          role: 'assistant',
          content: cm.roleplayFallback2,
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
            {cm.tabRoleplay}
          </button>
        </div>

        {subMode === 'community' && selectedCircleTag && (
          <button
            type="button"
            onClick={() => setSelectedCircleTag(null)}
            className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
          >
            {cm.filteringPrefix} {translateComfortTag(selectedCircleTag, language)} ·{' '}
            {cm.viewAll}
          </button>
        )}
      </div>

      {subMode === 'community' ? (
        <div className="space-y-10">
          {/* Quiet Circles Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cm.circles.map((circle, idx) => {
              const active = selectedCircleTag === circle.tag;
              const art = CIRCLE_ARTS[idx % CIRCLE_ARTS.length];
              return (
                <button
                  key={circle.tag}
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
      ) : activeScenario ? (
        /* Active Gentle Role-play Practice Canvas */
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveScenarioId(null)}
              aria-label={cm.backToScenariosAria}
              className="w-10 h-10 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="text-xs text-neutral-400 dark:text-neutral-500">
                {cm.gentleRoleplayLabel}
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
                  {cm.respondingStatus}
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSendRoleplay} className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={rpDraft}
              onChange={(e) => setRpDraft(e.target.value)}
              placeholder={cm.draftPlaceholder}
              className="flex-1 min-h-[48px] rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-5 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#ECECEC] dark:focus:bg-[#242424]"
            />
            <button
              type="submit"
              disabled={rpLoading || !rpDraft.trim()}
              aria-label={cm.sendAria}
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
            {cm.roleplayIntro}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {cm.scenarios.map((sc, idx) => (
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
                  <span>{cm.startPracticeBtn}</span>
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
