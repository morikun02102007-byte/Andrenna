import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Compass, Users } from 'lucide-react';
import type { Intent, MatchCandidate, Profile } from '../types/andrenna';
import { findKindredMatches } from '../lib/andrennaService';

interface IntentConnectionsViewProps {
  currentUser: Profile;
  activeIntent: Intent | null;
  searchQuery: string;
  onStartChat: (candidate: MatchCandidate) => Promise<void>;
  onOpenAssistant: () => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

export const IntentConnectionsView: React.FC<IntentConnectionsViewProps> = ({
  currentUser,
  activeIntent,
  searchQuery,
  onStartChat,
  onOpenAssistant,
  onSeedDemo,
  seeding,
}) => {
  const [matches, setMatches] = useState<MatchCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    findKindredMatches(currentUser, activeIntent)
      .then((list) => {
        if (active) setMatches(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentUser, activeIntent]);

  const filtered = matches.filter((m) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [
      m.profile.display_name,
      m.profile.handle,
      m.match_reason,
      m.intent.inferred_topic || '',
      m.profile.comfort_tags.join(' '),
    ]
      .join(' ')
      .toLowerCase();
  });

  const handleStart = async (candidate: MatchCandidate) => {
    setStartingId(candidate.profile.id);
    try {
      await onStartChat(candidate);
    } finally {
      setStartingId(null);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-10">
      {/* Top Active Intent Editorial Summary */}
      <div className="max-w-2xl space-y-3">
        <div className="text-xs text-neutral-400">Intent Connections</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111]">
          {activeIntent?.inferred_topic || 'Gentle, complementary matches'}
        </h1>
        <p className="text-sm text-neutral-500 leading-relaxed">
          {activeIntent
            ? `Mapped at a ${activeIntent.pace} pace · Seeking ${activeIntent.seeking.slice(0, 3).join(', ')}.`
            : 'Talk with the AI Companion to map your exact mood and intent, or connect directly with kindred members below.'}
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={onOpenAssistant}
            className="min-h-[40px] px-4 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#111111] hover:text-white text-xs font-medium text-[#111111] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{activeIntent ? 'Refine Intent with AI' : 'Map Intent with AI'}</span>
          </button>
        </div>
      </div>

      {/* Matches Masonry Grid */}
      {loading ? (
        <div className="py-16 text-sm text-neutral-400">
          Gathering kindred connections...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#F7F7F7] p-8 max-w-lg space-y-4">
          <div className="font-display text-xl font-semibold text-[#111111]">
            No kindred intents found yet
          </div>
          <p className="text-sm text-neutral-500">
            Seed 6 demo members to preview complementary AI Intent Graph matches immediately.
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
          {filtered.map((candidate) => (
            <div
              key={candidate.profile.id}
              className="break-inside-avoid mb-5 rounded-3xl bg-[#F7F7F7] p-6 space-y-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#111111]">
                    {candidate.profile.display_name}
                  </h2>
                  <div className="text-xs text-neutral-400">
                    @{candidate.profile.handle}
                  </div>
                </div>
                <span className="text-sm font-semibold text-[#111111] tabular-nums">
                  {candidate.match_score}% fit
                </span>
              </div>

              {candidate.intent.inferred_topic && (
                <div className="text-sm font-medium text-[#111111]">
                  {candidate.intent.inferred_topic}
                </div>
              )}

              <p className="text-sm text-neutral-600 leading-relaxed">
                {candidate.match_reason}
              </p>

              {candidate.profile.comfort_tags.length > 0 && (
                <div className="text-xs text-neutral-400">
                  {candidate.profile.comfort_tags.join(' · ')}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  disabled={startingId === candidate.profile.id}
                  onClick={() => handleStart(candidate)}
                  className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-[#111111] hover:bg-neutral-800 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <span>
                    {startingId === candidate.profile.id
                      ? 'Opening room...'
                      : 'Start 1-on-1 Chat'}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
