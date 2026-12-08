import React, { useState } from 'react';
import { Check, LogOut, Pencil, Users, X } from 'lucide-react';
import { COMFORT_TAGS, type Intent, type Profile } from '../types/andrenna';
import { updateProfile } from '../lib/andrennaService';

interface ProfileContentProps {
  profile: Profile;
  activeIntent: Intent | null;
  onProfileUpdated: (updated: Profile) => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
  seedFeedback: string | null;
  onSignOut: () => Promise<void>;
}

const ProfileCore: React.FC<ProfileContentProps> = ({
  profile,
  activeIntent,
  onProfileUpdated,
  onSeedDemo,
  seeding,
  seedFeedback,
  onSignOut,
}) => {
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(profile.bio || '');
  const [savingBio, setSavingBio] = useState(false);

  const handleToggleTag = async (tag: string) => {
    const current = profile.comfort_tags || [];
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    const updated = await updateProfile(profile.id, { comfort_tags: next });
    if (updated) onProfileUpdated(updated);
  };

  const handleSaveBio = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBio(true);
    try {
      const updated = await updateProfile(profile.id, { bio: bioDraft.trim() });
      if (updated) onProfileUpdated(updated);
      setEditingBio(false);
    } finally {
      setSavingBio(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="font-display text-3xl font-semibold text-[#111111]">
          {profile.display_name}
        </h2>
        <div className="text-sm text-neutral-400 tabular-nums">
          @{profile.handle} · {profile.completed_connections} completed{' '}
          {profile.completed_connections === 1 ? 'session' : 'sessions'}
        </div>
      </div>

      {/* Bio */}
      <div className="space-y-2">
        <div className="text-xs text-neutral-400">About your pace</div>
        {editingBio ? (
          <form onSubmit={handleSaveBio} className="space-y-3">
            <textarea
              rows={3}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder="Write a gentle note about your pace or interests..."
              className="w-full rounded-2xl bg-[#F4F4F4] px-4 py-3 text-sm text-[#111111] focus:outline-none resize-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingBio}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-medium cursor-pointer"
              >
                {savingBio ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBioDraft(profile.bio || '');
                  setEditingBio(false);
                }}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#F4F4F4] text-xs text-neutral-600 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div>
            <p className="text-sm text-neutral-700 leading-relaxed">
              {profile.bio || 'No bio yet—add a quiet note whenever you like.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setBioDraft(profile.bio || '');
                setEditingBio(true);
              }}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-[#111111] cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit note</span>
            </button>
          </div>
        )}
      </div>

      {/* Comfort Preferences */}
      <div className="space-y-3">
        <div className="text-xs text-neutral-400">Comfort preferences</div>
        <div className="flex flex-wrap gap-2">
          {COMFORT_TAGS.map((tag) => {
            const active = (profile.comfort_tags || []).includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                onClick={() => handleToggleTag(tag)}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111111] text-white'
                    : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111]'
                }`}
              >
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                <span>{tag}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Intent */}
      <div className="space-y-2">
        <div className="text-xs text-neutral-400">Active intent</div>
        <div className="rounded-3xl bg-[#F7F7F7] p-5">
          {activeIntent ? (
            <div className="space-y-1">
              <div className="text-sm font-medium text-[#111111]">
                {activeIntent.inferred_topic || 'Gentle connection'}
              </div>
              <div className="text-xs text-neutral-500">
                {activeIntent.pace} pace · {activeIntent.seeking.slice(0, 3).join(', ')}
              </div>
            </div>
          ) : (
            <p className="text-xs text-neutral-500">
              No active intent mapped yet. Chat with the AI Assistant whenever you feel ready.
            </p>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-3 pt-2">
        <button
          type="button"
          onClick={onSeedDemo}
          disabled={seeding}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] text-sm font-medium text-[#111111] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Users className="w-4 h-4" />
          <span>{seeding ? 'Seeding...' : 'Seed 6 Demo Members'}</span>
        </button>

        {seedFeedback && (
          <p className="text-xs text-neutral-500 text-center">{seedFeedback}</p>
        )}

        <button
          type="button"
          onClick={onSignOut}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-full bg-[#111111] hover:bg-neutral-800 text-sm font-medium text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
};

export const ProfileView: React.FC<ProfileContentProps> = (props) => {
  return (
    <div className="w-full max-w-2xl mx-auto py-4">
      <ProfileCore {...props} />
    </div>
  );
};

interface MobileProfileDrawerProps extends ProfileContentProps {
  open: boolean;
  onClose: () => void;
}

export const MobileProfileDrawer: React.FC<MobileProfileDrawerProps> = ({
  open,
  onClose,
  ...rest
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 md:hidden bg-black/35 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="User Menu"
    >
      <div className="w-[88%] max-w-sm h-full bg-white overflow-y-auto calm-scroll p-6 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Your Space</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="w-10 h-10 rounded-full bg-[#F4F4F4] flex items-center justify-center text-[#111111] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ProfileCore {...rest} />
      </div>
    </div>
  );
};
