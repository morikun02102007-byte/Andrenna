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
    title: 'Text-First Sanctuary',
    tag: 'Text-First',
    note: 'A zero-voice corner where written words are complete and unhurried.',
    art: 0 as const,
  },
  {
    title: 'Deaf & Mute Friendly',
    tag: 'Deaf / Mute Friendly',
    note: 'Visual thinkers and quiet communicators connecting on equal ground.',
    art: 2 as const,
  },
  {
    title: 'LGBTQ+ Safe Corner',
    tag: 'LGBTQ+',
    note: 'Come as you are without performing or explaining yourself.',
    art: 1 as const,
  },
  {
    title: 'Night Owl Co-Presence',
    tag: 'Night Owl',
    note: 'Soft late-night check-ins while reading, sketching, or working.',
    art: 3 as const,
  },
];

const ROLEPLAY_SCENARIOS = [
  {
    id: 'boundary',
    title: 'Setting a gentle boundary',
    subtitle: 'Practice saying no calmly when your social battery is low.',
    starter:
      'Let us gently practice together. Imagine I am a friend asking you to join a loud dinner tonight, and you want to decline warmly without guilt. How would you text me?',
  },
  {
    id: 'hello',
    title: 'Saying hello via text',
    subtitle: 'Practice starting a 1-on-1 conversation without overthinking.',
    starter:
      'Let us take this slowly. Imagine we just matched over a shared love for quiet tea and essays. Send me any relaxed first message—even two short lines.',
  },
  {
    id: 'feelings',
    title: 'Sharing how you actually feel',
    subtitle: 'Practice expressing tiredness or overwhelm in plain, honest words.',
    starter:
      'Here is a safe rehearsal space. Pretend I am someone you trust checking in on you: "Hey, how has this week been feeling for you?" Answer as honestly as feels comfortable.',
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
          message: `[Gentle text role-play scenario: "${activeScenario.title}"] Member replied: "${text}". Stay in character as a kind, patient conversation partner or gentle coach—acknowledge their message warmly and continue the calm role-play in 2-3 sentences.`,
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
            'That sounded calm, clear, and respectful. How did it feel to write that out?',
        },
      ]);
    } catch {
      setRpMessages((prev) => [
        ...prev,
        {
          id: `rp-e-${Date.now()}`,
          role: 'assistant',
          content:
            'Thank you for practicing that line—it came across thoughtfully and gently.',
        },
      ]);
    } finally {
      setRpLoading(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8">
      {/* Minimal Sub-mode Switcher */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setSubMode('community')}
            className={`text-lg font-display font-semibold pb-1 transition-colors cursor-pointer ${
              subMode === 'community'
                ? 'text-[#111111] underline underline-offset-8 decoration-2'
                : 'text-neutral-400 hover:text-[#111111]'
            }`}
          >
            Community
          </button>
          <button
            type="button"
            onClick={() => setSubMode('roleplay')}
            className={`text-lg font-display font-semibold pb-1 transition-colors cursor-pointer ${
              subMode === 'roleplay'
                ? 'text-[#111111] underline underline-offset-8 decoration-2'
                : 'text-neutral-400 hover:text-[#111111]'
            }`}
          >
            Gentle Role-play
          </button>
        </div>

        {subMode === 'community' && selectedCircleTag && (
          <button
            type="button"
            onClick={() => setSelectedCircleTag(null)}
            className="text-xs text-neutral-500 hover:text-[#111111] underline underline-offset-4 cursor-pointer"
          >
            Showing {selectedCircleTag} · Show all circles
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
                      ? 'bg-[#111111] text-white'
                      : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] text-[#111111]'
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
                      active ? 'text-neutral-300' : 'text-neutral-500'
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
            <div className="rounded-3xl bg-[#F7F7F7] p-8 max-w-lg space-y-4">
              <div className="font-display text-xl font-semibold text-[#111111]">
                No community members in this circle yet
              </div>
              <p className="text-sm text-neutral-500">
                Seed 6 demo members to explore diverse, quiet community profiles.
              </p>
              <button
                type="button"
                onClick={onSeedDemo}
                disabled={seeding}
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Users className="w-4 h-4" />
                <span>{seeding ? 'Seeding...' : 'Seed 6 Demo Members'}</span>
              </button>
            </div>
          ) : (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-5">
              {filteredMembers.map((member) => (
                <div
                  key={member.id}
                  className="break-inside-avoid mb-5 rounded-3xl bg-[#F7F7F7] p-6 space-y-3.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#111111]">
                      {member.display_name}
                    </h3>
                    <span className="text-xs text-neutral-400 tabular-nums">
                      {member.completed_connections} sessions
                    </span>
                  </div>

                  <div className="text-xs text-neutral-400">
                    @{member.handle}
                  </div>

                  <p className="text-sm text-neutral-600 leading-relaxed">
                    {member.bio || 'Quiet member open to gentle text-first chats.'}
                  </p>

                  {member.comfort_tags.length > 0 && (
                    <div className="text-xs text-neutral-400">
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
                          'Connected from Community circles.'
                        );
                      } finally {
                        setStartingId(null);
                      }
                    }}
                    className="mt-1 min-h-[42px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {startingId === member.id ? 'Opening...' : 'Chat 1-on-1'}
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
              aria-label="Back to scenarios"
              className="w-10 h-10 rounded-full bg-[#F4F4F4] flex items-center justify-center text-[#111111] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="text-xs text-neutral-400">Gentle Role-play</div>
              <h2 className="font-display text-xl font-semibold text-[#111111]">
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
                      ? 'bg-[#111111] text-white'
                      : 'bg-[#F6F6F6] text-[#111111]'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {rpLoading && (
              <div className="flex justify-start">
                <div className="rounded-3xl bg-[#F6F6F6] px-5 py-3.5 text-sm text-neutral-400">
                  Thinking gently...
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSendRoleplay} className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={rpDraft}
              onChange={(e) => setRpDraft(e.target.value)}
              placeholder="Write your practice reply..."
              className="flex-1 min-h-[48px] rounded-full bg-[#F4F4F4] px-5 py-3 text-sm text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:bg-[#ECECEC]"
            />
            <button
              type="submit"
              disabled={rpLoading || !rpDraft.trim()}
              aria-label="Send practice reply"
              className="w-12 h-12 rounded-full bg-[#111111] text-white flex items-center justify-center disabled:opacity-30 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        /* Role-play Scenarios Masonry Grid */
        <div className="space-y-6">
          <p className="text-sm text-neutral-500 max-w-xl">
            Practice low-pressure conversations in private text before stepping into real chats—zero judgment, completely at your pace.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {ROLEPLAY_SCENARIOS.map((sc, idx) => (
              <div
                key={sc.id}
                onClick={() => handleOpenScenario(sc)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleOpenScenario(sc)}
                className="rounded-3xl bg-[#F7F7F7] hover:bg-[#EFEFEF] p-6 space-y-4 transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-2xl">
                    <MinimalArt variant={((idx + 1) % 4) as 0 | 1 | 2 | 3} />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#111111]">
                    {sc.title}
                  </h3>
                  <p className="text-sm text-neutral-500 leading-relaxed">
                    {sc.subtitle}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] pt-2">
                  <span>Start practice</span>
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
