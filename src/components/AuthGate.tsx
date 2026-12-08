import React, { useState } from 'react';
import { ArrowRight, AlertCircle, Check } from 'lucide-react';
import { COMFORT_TAGS, type Profile } from '../types/andrenna';
import { signInMember, signUpMember } from '../lib/andrennaService';

interface AuthGateProps {
  onAuthenticated: (profile: Profile) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([
    'Text-First',
    'Quiet / Introvert',
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        const res = await signUpMember({
          displayName,
          handle,
          email,
          password,
          comfortTags: selectedTags,
        });
        if (res.error) {
          setError(res.error);
        } else if (res.profile) {
          onAuthenticated(res.profile);
        }
      } else {
        const res = await signInMember({ email, password });
        if (res.error) {
          setError(res.error);
        } else if (res.profile) {
          onAuthenticated(res.profile);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white text-[#111111] flex flex-col justify-center px-6 py-12 sm:px-12">
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 items-center">
        {/* Left Editorial Introduction */}
        <div className="md:col-span-6 space-y-8">
          <div className="font-display text-lg font-bold tracking-[0.14em] uppercase text-[#111111]">
            ANDRENNA
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-[#111111]">
            Less noise. More quiet connection.
          </h1>

          <p className="text-base leading-relaxed text-neutral-500 max-w-md">
            A no-newsfeed space built for introverts, quiet minds, LGBTQ+ members,
            deaf or mute individuals, and anyone seeking calm, text-first 1-on-1
            conversations without likes or follower counts.
          </p>

          <div className="space-y-3 text-sm text-neutral-500 pt-2">
            <div>01 · Ephemeral 12-hour Signals with zero view counters</div>
            <div>02 · AI Companion & Intent Graph for gentle matching</div>
            <div>03 · Unhurried 1-on-1 text rooms, voice-free by design</div>
          </div>
        </div>

        {/* Right Borderless Minimal Auth Surface */}
        <div className="md:col-span-6 bg-[#F7F7F7] rounded-3xl p-7 sm:p-10">
          <div className="flex items-center gap-6 mb-7">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`text-sm font-medium pb-1.5 transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'text-[#111111] underline underline-offset-8 decoration-2'
                  : 'text-neutral-400 hover:text-[#111111]'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`text-sm font-medium pb-1.5 transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'text-[#111111] underline underline-offset-8 decoration-2'
                  : 'text-neutral-400 hover:text-[#111111]'
              }`}
            >
              Sign In
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="display-name"
                    className="block text-xs font-medium text-neutral-500 mb-1.5"
                  >
                    Display Name
                  </label>
                  <input
                    id="display-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Minh Anh"
                    className="w-full min-h-[46px] rounded-2xl bg-white px-4 py-2.5 text-sm text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-[#111111]/25"
                  />
                </div>
                <div>
                  <label
                    htmlFor="handle-input"
                    className="block text-xs font-medium text-neutral-500 mb-1.5"
                  >
                    Handle
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-4 text-sm text-neutral-400 select-none">
                      @
                    </span>
                    <input
                      id="handle-input"
                      type="text"
                      required
                      value={handle}
                      onChange={(e) =>
                        setHandle(
                          e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase()
                        )
                      }
                      placeholder="minhanh"
                      className="w-full min-h-[46px] rounded-2xl bg-white pl-8 pr-4 py-2.5 text-sm text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-[#111111]/25"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="email-input"
                className="block text-xs font-medium text-neutral-500 mb-1.5"
              >
                Email
              </label>
              <input
                id="email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[46px] rounded-2xl bg-white px-4 py-2.5 text-sm text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-[#111111]/25"
              />
            </div>

            <div>
              <label
                htmlFor="password-input"
                className="block text-xs font-medium text-neutral-500 mb-1.5"
              >
                Password
              </label>
              <input
                id="password-input"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full min-h-[46px] rounded-2xl bg-white px-4 py-2.5 text-sm text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-[#111111]/25"
              />
            </div>

            {mode === 'signup' && (
              <div className="pt-1">
                <span className="block text-xs font-medium text-neutral-500 mb-2">
                  Comfort preferences
                </span>
                <div className="flex flex-wrap gap-2">
                  {COMFORT_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(tag)}
                        className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#111111] text-white'
                            : 'bg-white text-neutral-600 hover:text-[#111111]'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] mt-3 inline-flex items-center justify-center gap-2 rounded-full bg-[#111111] hover:bg-neutral-800 text-white font-medium text-sm px-6 py-3 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <span>
                {submitting
                  ? 'Opening your space...'
                  : mode === 'signup'
                    ? 'Enter Andrenna'
                    : 'Sign In'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
