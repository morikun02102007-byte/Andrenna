import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Mail,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  LEGAL_DOCUMENTS,
  type LegalDocId,
} from '../data/legalDocuments';
import { useLanguage } from '../lib/i18n';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MinimalFooter, type InfoRoute } from './MinimalFooter';
import { ThemeSwitcher } from './ThemeSwitcher';

interface LegalCenterViewProps {
  activeRoute: InfoRoute;
  onSelectRoute: (route: InfoRoute) => void;
  onClose: () => void;
  embeddedInModal?: boolean;
}

const SUPPORT_TICKETS_KEY = 'andrenna_support_inquiries_v1';

export const LegalCenterView: React.FC<LegalCenterViewProps> = ({
  activeRoute,
  onSelectRoute,
  onClose,
  embeddedInModal = false,
}) => {
  const { pages } = useLanguage();
  const lg = pages.legal;

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactTopic, setContactTopic] = useState<string>('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSubmitted, setContactSubmitted] = useState<string | null>(null);

  const effectiveTopic =
    contactTopic && lg.topics.includes(contactTopic) ? contactTopic : lg.topics[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeDoc =
    activeRoute !== 'hub' && activeRoute !== 'about' && activeRoute !== 'contact'
      ? LEGAL_DOCUMENTS.find((d) => d.id === activeRoute) || LEGAL_DOCUMENTS[0]
      : null;

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSubmitted(null);

    if (!contactName.trim() || !contactMessage.trim()) {
      setContactError(lg.errMissing);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setContactError(lg.errEmail);
      return;
    }

    const ticket = {
      id: `ADR-${Date.now().toString().slice(-6)}`,
      name: contactName.trim(),
      email: contactEmail.trim().toLowerCase(),
      topic: effectiveTopic,
      message: contactMessage.trim(),
      created_at: new Date().toISOString(),
    };

    try {
      const raw = localStorage.getItem(SUPPORT_TICKETS_KEY);
      const list = raw ? (JSON.parse(raw) as unknown[]) : [];
      list.push(ticket);
      localStorage.setItem(SUPPORT_TICKETS_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage failures
    }

    setContactSubmitted(`${lg.submittedPrefix} ${ticket.id} ${lg.submittedSuffix}`);
    setContactMessage('');
  };

  return (
    <div
      className={
        embeddedInModal
          ? 'fixed inset-0 z-50 bg-white dark:bg-[#0B0B0B] overflow-y-auto calm-scroll text-[#111111] dark:text-[#F5F5F5]'
          : 'min-h-screen w-full bg-white dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F5F5F5]'
      }
      role={embeddedInModal ? 'dialog' : undefined}
      aria-modal={embeddedInModal ? 'true' : undefined}
      aria-label={lg.hubTitle}
    >
      {/* Top Floating Minimal Bar */}
      <div className="sticky top-0 z-20 bg-white/90 dark:bg-[#0B0B0B]/90 backdrop-blur-sm px-5 py-4 sm:px-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={activeDoc ? () => onSelectRoute('hub') : onClose}
            className="inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs sm:text-sm font-medium text-[#111111] dark:text-[#F5F5F5] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{activeDoc ? lg.allDocsBtn : lg.backBtn}</span>
          </button>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button
              type="button"
              onClick={() => onSelectRoute('hub')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeRoute === 'hub' || activeDoc
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
              }`}
            >
              {lg.tabHub}
            </button>
            <button
              type="button"
              onClick={() => onSelectRoute('about')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeRoute === 'about'
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
              }`}
            >
              {lg.tabAbout}
            </button>
            <button
              type="button"
              onClick={() => onSelectRoute('contact')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeRoute === 'contact'
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
              }`}
            >
              {lg.tabContact}
            </button>
            <LanguageSwitcher variant="header" />
            <ThemeSwitcher variant="icon" />
            {embeddedInModal && (
              <button
                type="button"
                onClick={onClose}
                aria-label={lg.backBtn}
                className="w-9 h-9 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-5 sm:px-10 pt-8 pb-16 space-y-12">
        {/* LEGAL CENTER HUB */}
        {activeRoute === 'hub' && (
          <div className="space-y-10">
            <div className="max-w-2xl space-y-3">
              <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500">
                {lg.hubBadge}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                {lg.hubTitle}
              </h1>
              <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {lg.hubDesc}
              </p>
            </div>

            {/* Honest Legal Draft Notice */}
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 flex items-start gap-3.5">
              <ShieldCheck className="w-5 h-5 shrink-0 text-[#111111] dark:text-[#F5F5F5] mt-0.5" />
              <div className="space-y-1 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                <div className="font-medium text-[#111111] dark:text-[#F5F5F5] flex items-center gap-2 flex-wrap">
                  <span>{lg.draftTitle}</span>
                  <span className="inline-block px-2 py-0.5 rounded-full bg-white dark:bg-[#242424] text-[#111111] dark:text-[#F5F5F5] text-[11px] font-medium">
                    {lg.draftBadge}
                  </span>
                </div>
                <p>{lg.draftDesc}</p>
              </div>
            </div>

            {/* 10 Policies Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LEGAL_DOCUMENTS.map((doc, idx) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onSelectRoute(doc.id)}
                  className="text-left rounded-3xl bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] p-6 space-y-3 transition-colors group cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-neutral-400 dark:text-neutral-500">
                    <span className="font-mono-tabular">
                      {String(idx + 1).padStart(2, '0')} · v{doc.version}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-[#111111] dark:group-hover:text-[#F5F5F5] transition-colors" />
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    {doc.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {doc.summary}
                  </p>
                  <div className="pt-1 text-[11px] text-neutral-400 dark:text-neutral-500">
                    {lg.updatedPrefix}: {doc.updatedAt}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* INDIVIDUAL POLICY READER */}
        {activeDoc && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            {/* Document Quick Switcher */}
            <aside className="lg:col-span-4 space-y-3">
              <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500 px-1">
                {lg.docsSidebarTitle}
              </div>
              <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
                {LEGAL_DOCUMENTS.map((doc) => {
                  const active = doc.id === activeDoc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => onSelectRoute(doc.id as LegalDocId)}
                      className={`shrink-0 text-left px-3.5 py-2.5 rounded-2xl text-xs transition-colors flex items-center gap-2 cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] font-medium'
                          : 'bg-[#F7F7F7] lg:bg-transparent dark:bg-[#161616] dark:lg:bg-transparent text-neutral-600 dark:text-neutral-300 hover:bg-[#F4F4F4] dark:hover:bg-[#1C1C1C] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{doc.title}</span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Policy Body */}
            <article className="lg:col-span-8 max-w-3xl space-y-8">
              <header className="space-y-3 pb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400 dark:text-neutral-500">
                  <span>
                    {lg.versionPrefix} {activeDoc.version}
                  </span>
                  <span>·</span>
                  <span>
                    {lg.updatedPrefix} {activeDoc.updatedAt}
                  </span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                  {activeDoc.title}
                </h1>
                <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {activeDoc.summary}
                </p>
              </header>

              <div className="space-y-7">
                {activeDoc.sections.map((sec) => (
                  <section key={sec.heading} className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg sm:text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                        {sec.heading}
                      </h2>
                      {sec.needsLegalReview && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] text-neutral-600 dark:text-neutral-300 text-[11px] font-medium">
                          {lg.draftBadge}
                        </span>
                      )}
                    </div>
                    <div className="space-y-2.5 text-sm sm:text-[15px] text-neutral-700 dark:text-neutral-300 leading-relaxed">
                      {sec.body.map((paragraph, idx) => (
                        <p key={idx}>{paragraph}</p>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </article>
          </div>
        )}

        {/* ABOUT PAGE */}
        {activeRoute === 'about' && (
          <div className="max-w-3xl space-y-10">
            <div className="space-y-3">
              <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500">
                {lg.aboutTagline}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-[#111111] dark:text-[#F5F5F5]">
                {lg.aboutTitle}
              </h1>
              <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {lg.aboutDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {lg.aboutCards.map((card) => (
                <div
                  key={card.badge}
                  className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-2"
                >
                  <div className="text-xs text-neutral-400 dark:text-neutral-500">
                    {card.badge}
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    {card.title}
                  </h2>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CONTACT PAGE */}
        {activeRoute === 'contact' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500">
                  {lg.contactTagline}
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                  {lg.contactTitle}
                </h1>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {lg.contactDesc}
                </p>
              </div>

              <div className="space-y-3">
                <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-1">
                  <div className="text-xs text-neutral-400 dark:text-neutral-500 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span>{lg.generalSupport}</span>
                  </div>
                  <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                    hello@andrenna.vn
                  </div>
                </div>

                <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-1">
                  <div className="text-xs text-neutral-400 dark:text-neutral-500">
                    {lg.privacyDmca}
                  </div>
                  <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                    legal@andrenna.vn · safety@andrenna.vn
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleContactSubmit}
                className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 sm:p-8 space-y-4"
              >
                <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                  {lg.sendDirectTitle}
                </div>

                {contactError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-2xl bg-red-50 dark:bg-red-950/60 px-4 py-3 text-xs sm:text-sm text-red-900 dark:text-red-200"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-300" />
                    <span>{contactError}</span>
                  </div>
                )}

                {contactSubmitted && (
                  <div className="flex items-start gap-2 rounded-2xl bg-white dark:bg-[#222222] px-4 py-3 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5]">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{contactSubmitted}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1.5"
                    >
                      {lg.nameLabel}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Alex"
                      className="w-full min-h-[46px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1.5"
                    >
                      {lg.emailLabel}
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full min-h-[46px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {lg.topicLabel}
                  </label>
                  <select
                    id="contact-topic"
                    value={effectiveTopic}
                    onChange={(e) => setContactTopic(e.target.value)}
                    className="w-full min-h-[46px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  >
                    {lg.topics.map((topic) => (
                      <option key={topic} value={topic}>
                        {topic}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {lg.messageLabel}
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder={lg.messagePlaceholder}
                    className="w-full rounded-2xl bg-white dark:bg-[#222222] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{lg.sendBtn}</span>
                </button>
              </form>
            </div>
          </div>
        )}

        <MinimalFooter onOpenInfo={onSelectRoute} compact />
      </div>
    </div>
  );
};
