import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Feather,
  Image as ImageIcon,
  Mail,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { StoriesEditorModal } from './StoriesEditorModal';
import {
  type Profile,
  type SavedSpaceItem,
  type Signal,
  type SlowLetter,
  type SmallGroupMessage,
} from '../types/andrenna';
import { useLanguage } from '../lib/i18n';
import {
  SMALL_GROUP_ROOMS,
  createSlowLetter,
  deleteSavedSpaceItem,
  fetchSavedSpaces,
  fetchSlowLetters,
  fetchSmallGroupMessages,
  saveSpaceItem,
  sendSmallGroupMessage,
} from '../lib/andrennaService';

export type AssistantDrawerKind =
  | null
  | 'short-signal'
  | 'small-group'
  | 'slow-letter'
  | 'saved-space';

interface AssistantFeatureDrawersProps {
  activeDrawer: AssistantDrawerKind;
  initialRoomId?: string;
  currentUser: Profile;
  onClose: () => void;
  onSignalCreated: (signal: Signal) => void;
}

function formatShortTime(iso: string, locale: string): string {
  try {
    return new Date(iso).toLocaleString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return '';
  }
}

async function compressSavedImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(720 / img.width, 540 / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Không thể đọc ảnh.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.readAsDataURL(file);
  });
}

export const AssistantFeatureDrawers: React.FC<AssistantFeatureDrawersProps> = ({
  activeDrawer,
  initialRoomId,
  currentUser,
  onClose,
  onSignalCreated,
}) => {
  const { pages, languageMeta } = useLanguage();
  const d = pages.drawers;

  // Small group state
  const [roomId, setRoomId] = useState<string>(
    initialRoomId || SMALL_GROUP_ROOMS[0].id
  );
  const [groupMessages, setGroupMessages] = useState<SmallGroupMessage[]>([]);
  const [groupDraft, setGroupDraft] = useState('');

  // Slow letter state
  const [letters, setLetters] = useState<SlowLetter[]>([]);
  const [letterTitle, setLetterTitle] = useState('');
  const [letterContent, setLetterContent] = useState('');
  const [letterMood, setLetterMood] = useState('');
  const [letterPace, setLetterPace] = useState('');

  // Saved space state
  const [savedItems, setSavedItems] = useState<SavedSpaceItem[]>([]);
  const [spaceTitle, setSpaceTitle] = useState('');
  const [spaceContent, setSpaceContent] = useState('');
  const [spaceImage, setSpaceImage] = useState('');

  useEffect(() => {
    if (initialRoomId) {
      setRoomId(initialRoomId);
    }
  }, [initialRoomId]);

  useEffect(() => {
    if (activeDrawer === 'small-group') {
      setGroupMessages(fetchSmallGroupMessages(roomId));
    } else if (activeDrawer === 'slow-letter') {
      setLetters(fetchSlowLetters());
    } else if (activeDrawer === 'saved-space') {
      setSavedItems(fetchSavedSpaces(currentUser.id));
    }
  }, [activeDrawer, roomId, currentUser.id]);

  if (!activeDrawer) return null;

  if (activeDrawer === 'short-signal') {
    return (
      <StoriesEditorModal
        open
        currentUser={currentUser}
        onClose={onClose}
        onSignalCreated={onSignalCreated}
      />
    );
  }

  const currentRoom =
    SMALL_GROUP_ROOMS.find((r) => r.id === roomId) || SMALL_GROUP_ROOMS[0];

  const handleSendGroupMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupDraft.trim()) return;
    const msg = sendSmallGroupMessage({
      roomId,
      sender: currentUser,
      content: groupDraft.trim(),
    });
    if (msg) {
      setGroupMessages((prev) => [...prev, msg]);
      setGroupDraft('');
    }
  };

  const handleCreateLetter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!letterTitle.trim() || !letterContent.trim()) return;
    const created = createSlowLetter({
      author: currentUser,
      title: letterTitle,
      content: letterContent,
      moodLabel: letterMood || d.moodOptions[0],
      paceLabel: letterPace || d.paceOptions[0],
    });
    if (created) {
      setLetters((prev) => [created, ...prev]);
      setLetterTitle('');
      setLetterContent('');
    }
  };

  const handleSpaceImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressSavedImage(file);
    setSpaceImage(compressed);
  };

  const handleSaveSpaceItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spaceTitle.trim() && !spaceContent.trim() && !spaceImage) return;
    const saved = saveSpaceItem({
      userId: currentUser.id,
      kind: spaceImage ? 'image' : 'note',
      title: spaceTitle,
      content: spaceContent,
      imageUrl: spaceImage || undefined,
    });
    if (saved) {
      setSavedItems((prev) => [saved, ...prev]);
      setSpaceTitle('');
      setSpaceContent('');
      setSpaceImage('');
    }
  };

  const handleDeleteSpaceItem = (id: string) => {
    deleteSavedSpaceItem(id);
    setSavedItems((prev) => prev.filter((item) => item.id !== id));
  };

  const titleByKind: Record<Exclude<AssistantDrawerKind, null>, string> = {
    'short-signal': d.titles['short-signal'],
    'small-group': d.titles['small-group'],
    'slow-letter': d.titles['slow-letter'],
    'saved-space': d.titles['saved-space'],
  };

  const IconByKind: Record<
    Exclude<AssistantDrawerKind, null>,
    React.ComponentType<{ className?: string }>
  > = {
    'short-signal': Feather,
    'small-group': Users,
    'slow-letter': Mail,
    'saved-space': Bookmark,
  };
  const HeaderIcon = IconByKind[activeDrawer];
  const effectiveMood =
    letterMood && d.moodOptions.includes(letterMood) ? letterMood : d.moodOptions[0];
  const effectivePace =
    letterPace && d.paceOptions.includes(letterPace) ? letterPace : d.paceOptions[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/35 dark:bg-black/70 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={titleByKind[activeDrawer]}
    >
      <div className="w-full max-w-lg h-full bg-white dark:bg-[#0B0B0B] border-l border-black/[0.06] dark:border-white/[0.08] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <HeaderIcon className="w-4 h-4 text-[#111111] dark:text-[#F5F5F5] shrink-0" />
            <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
              {titleByKind[activeDrawer]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={d.closeAria}
            className="w-10 h-10 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto calm-scroll p-6 space-y-6">
          {/* 2. SMALL GROUP ROOMS */}
          {activeDrawer === 'small-group' && (
            <div className="space-y-5 flex flex-col min-h-full">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {SMALL_GROUP_ROOMS.map((room) => {
                  const active = room.id === roomId;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => setRoomId(room.id)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                          : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
                      }`}
                    >
                      {room.title}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] p-4 space-y-1">
                <div className="text-xs text-neutral-400 dark:text-neutral-500">
                  {currentRoom.rhythm_label}
                </div>
                <p className="text-sm text-neutral-700 dark:text-neutral-300">
                  {currentRoom.subtitle}
                </p>
              </div>

              <div className="flex-1 space-y-3 min-h-[200px]">
                {groupMessages.length === 0 ? (
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 py-8 text-center">
                    {d.emptyRoom}
                  </p>
                ) : (
                  groupMessages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-400 dark:text-neutral-500">
                        <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                          {m.sender_name}
                        </span>
                        <span className="tabular-nums">
                          {formatShortTime(m.created_at, languageMeta.htmlLang)}
                        </span>
                      </div>
                      <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-wrap">
                        {m.content}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={handleSendGroupMessage}
                className="flex items-center gap-2 pt-2 sticky bottom-0 bg-white dark:bg-[#0B0B0B]"
              >
                <input
                  type="text"
                  value={groupDraft}
                  onChange={(e) => setGroupDraft(e.target.value)}
                  placeholder={d.roomPlaceholder}
                  className="flex-1 min-h-[46px] rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!groupDraft.trim()}
                  aria-label={d.sendRoomAria}
                  className="w-11 h-11 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] flex items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* 3. SLOW LETTERS */}
          {activeDrawer === 'slow-letter' && (
            <div className="space-y-6">
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {d.slowLetterIntro}
              </p>

              <form
                onSubmit={handleCreateLetter}
                className="rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-3.5"
              >
                <input
                  type="text"
                  required
                  value={letterTitle}
                  onChange={(e) => setLetterTitle(e.target.value)}
                  placeholder={d.letterTitlePlaceholder}
                  className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#222222] px-3.5 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={effectiveMood}
                    onChange={(e) => setLetterMood(e.target.value)}
                    className="min-h-[40px] rounded-xl bg-white dark:bg-[#222222] px-3 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  >
                    {d.moodOptions.map((mood) => (
                      <option key={mood} value={mood}>
                        {mood}
                      </option>
                    ))}
                  </select>
                  <select
                    value={effectivePace}
                    onChange={(e) => setLetterPace(e.target.value)}
                    className="min-h-[40px] rounded-xl bg-white dark:bg-[#222222] px-3 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  >
                    {d.paceOptions.map((paceOpt) => (
                      <option key={paceOpt} value={paceOpt}>
                        {paceOpt}
                      </option>
                    ))}
                  </select>
                </div>

                <textarea
                  rows={4}
                  required
                  value={letterContent}
                  onChange={(e) => setLetterContent(e.target.value)}
                  placeholder={d.letterContentPlaceholder}
                  className="w-full rounded-xl bg-white dark:bg-[#222222] px-3.5 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none resize-none"
                />

                <button
                  type="submit"
                  disabled={!letterTitle.trim() || !letterContent.trim()}
                  className="min-h-[42px] px-5 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{d.sendLetterBtn}</span>
                </button>
              </form>

              <div className="space-y-3">
                <div className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                  {d.recentLettersCount} ({letters.length})
                </div>
                {letters.length === 0 ? (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {d.noLetters}
                  </p>
                ) : (
                  letters.map((lt) => (
                    <div
                      key={lt.id}
                      className="rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] p-4 space-y-2"
                    >
                      <div className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                        {lt.author_name} · {lt.mood_label} · {lt.pace_label} ·{' '}
                        {formatShortTime(lt.created_at, languageMeta.htmlLang)}
                      </div>
                      <div className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                        {lt.title}
                      </div>
                      <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-wrap">
                        {lt.content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 4. SAVED SPACE / IMAGES */}
          {activeDrawer === 'saved-space' && (
            <div className="space-y-6">
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {d.savedSpaceIntro}
              </p>

              <form
                onSubmit={handleSaveSpaceItem}
                className="rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-3.5"
              >
                <input
                  type="text"
                  value={spaceTitle}
                  onChange={(e) => setSpaceTitle(e.target.value)}
                  placeholder={d.spaceTitlePlaceholder}
                  className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#222222] px-3.5 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none"
                />

                <textarea
                  rows={3}
                  value={spaceContent}
                  onChange={(e) => setSpaceContent(e.target.value)}
                  placeholder={d.spaceContentPlaceholder}
                  className="w-full rounded-xl bg-white dark:bg-[#222222] px-3.5 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none resize-none"
                />

                {spaceImage && (
                  <div className="relative rounded-xl overflow-hidden max-h-48">
                    <img
                      src={spaceImage}
                      alt={spaceTitle || d.titles['saved-space']}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <label className="min-h-[40px] px-3.5 py-2 rounded-full bg-white dark:bg-[#222222] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{spaceImage ? d.changeImage : d.addImage}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSpaceImageUpload}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={!spaceTitle.trim() && !spaceContent.trim() && !spaceImage}
                    className="min-h-[40px] px-5 py-2 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-medium cursor-pointer disabled:opacity-40 whitespace-nowrap"
                  >
                    {d.saveToSpaceBtn}
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                <div className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                  {d.savedCount} ({savedItems.length})
                </div>
                {savedItems.length === 0 ? (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {d.noSavedItems}
                  </p>
                ) : (
                  savedItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums">
                            {formatShortTime(item.created_at, languageMeta.htmlLang)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteSpaceItem(item.id)}
                          aria-label={d.deleteSavedAria}
                          className="w-8 h-8 rounded-full hover:bg-white dark:hover:bg-[#242424] flex items-center justify-center text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full max-h-48 object-cover rounded-xl"
                        />
                      )}
                      {item.content && (
                        <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-wrap">
                          {item.content}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
