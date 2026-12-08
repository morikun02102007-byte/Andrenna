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
  LEGAL_LAST_UPDATED,
  type LegalDocId,
} from '../data/legalDocuments';
import { MinimalFooter, type InfoRoute } from './MinimalFooter';
import { ThemeSwitcher } from './ThemeSwitcher';

interface LegalCenterViewProps {
  activeRoute: InfoRoute;
  onSelectRoute: (route: InfoRoute) => void;
  onClose: () => void;
  embeddedInModal?: boolean;
}

const SUPPORT_TICKETS_KEY = 'andrenna_support_inquiries_v1';

const INQUIRY_TOPICS = [
  'Hỗ trợ tài khoản & kỹ thuật',
  'Quyền riêng tư & Xóa dữ liệu (Nghị định 13)',
  'Báo cáo an toàn / Quấy rối',
  'Khiếu nại bản quyền / DMCA',
  'Góp ý phát triển ANDRENNA',
] as const;

export const LegalCenterView: React.FC<LegalCenterViewProps> = ({
  activeRoute,
  onSelectRoute,
  onClose,
  embeddedInModal = false,
}) => {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactTopic, setContactTopic] = useState<string>(INQUIRY_TOPICS[0]);
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSubmitted, setContactSubmitted] = useState<string | null>(null);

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
      setContactError('Vui lòng nhập tên của bạn và nội dung cần trao đổi.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setContactError('Vui lòng nhập email liên hệ hợp lệ để chúng tôi phản hồi.');
      return;
    }

    const ticket = {
      id: `ADR-${Date.now().toString().slice(-6)}`,
      name: contactName.trim(),
      email: contactEmail.trim().toLowerCase(),
      topic: contactTopic,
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

    setContactSubmitted(
      `Yêu cầu mã ${ticket.id} đã được ghi nhận trên thiết bị của bạn. Đối với yêu cầu pháp lý khẩn cấp (xóa dữ liệu, DMCA hoặc an toàn), vui lòng gửi thêm tới email legal@andrenna.vn.`
    );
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
      aria-label="Trung tâm thông tin và pháp lý ANDRENNA"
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
            <span>{activeDoc ? 'Tất cả tài liệu Legal Center' : 'Quay lại'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectRoute('hub')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeRoute === 'hub' || activeDoc
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
              }`}
            >
              Legal Center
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
              About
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
              Contact
            </button>
            <ThemeSwitcher variant="icon" />
            {embeddedInModal && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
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
                ANDRENNA · Legal Center · Cập nhật {LEGAL_LAST_UPDATED} · Phiên bản 1.0.0
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                Trung tâm Pháp lý & Quyền riêng tư
              </h1>
              <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Toàn bộ 10 tài liệu quy định cách ANDRENNA vận hành mạng xã hội không newsfeed, bảo vệ dữ liệu cá nhân theo định hướng Nghị định 13/2023/NĐ-CP và sử dụng AI có trách nhiệm.
              </p>
            </div>

            {/* Honest Legal Draft Notice */}
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 flex items-start gap-3.5">
              <ShieldCheck className="w-5 h-5 shrink-0 text-[#111111] dark:text-[#F5F5F5] mt-0.5" />
              <div className="space-y-1 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                <div className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                  Lưu ý minh bạch về tình trạng văn bản
                </div>
                <p>
                  Các tài liệu dưới đây là bản dự thảo được xây dựng sát với kiến trúc kỹ thuật thực tế của ANDRENNA tại Việt Nam. Các mục có nhãn{' '}
                  <span className="inline-block px-2 py-0.5 rounded-full bg-white dark:bg-[#242424] text-[#111111] dark:text-[#F5F5F5] text-[11px] font-medium">
                    Cần luật sư rà soát
                  </span>{' '}
                  cần được luật sư hành nghề tại Việt Nam thẩm định chính thức trước khi triển khai thương mại quy mô lớn.
                </p>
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
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      {doc.title}
                    </h2>
                    <div className="text-xs text-neutral-400 dark:text-neutral-500">
                      {doc.englishTitle}
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {doc.summary}
                  </p>
                  <div className="pt-1 text-[11px] text-neutral-400 dark:text-neutral-500">
                    Cập nhật: {doc.updatedAt}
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
                10 tài liệu pháp lý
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
                  <span>{activeDoc.englishTitle}</span>
                  <span>·</span>
                  <span>Phiên bản {activeDoc.version}</span>
                  <span>·</span>
                  <span>Cập nhật {activeDoc.updatedAt}</span>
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
                          Cần luật sư rà soát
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
                ANDRENNA – Made in Vietnam 🇻🇳
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-[#111111] dark:text-[#F5F5F5]">
                A social universe for people who share the same frequency.
              </h1>
              <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-300 leading-relaxed">
                ANDRENNA là sản phẩm công nghệ được thiết kế và phát triển tại Việt Nam, với mong muốn tạo ra một không gian mạng dịu nhẹ cho những người thấy mệt mỏi trước newsfeed ồn ào.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-2">
                <div className="text-xs text-neutral-400 dark:text-neutral-500">
                  01 · Không newsfeed
                </div>
                <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Không thuật toán gây nghiện
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Không đếm lượt thích, không bảng xếp hạng công khai và không cuộn vô tận. Bạn chủ động chọn nhịp độ xuất hiện của mình.
                </p>
              </div>

              <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-2">
                <div className="text-xs text-neutral-400 dark:text-neutral-500">
                  02 · Hòa nhập & an toàn
                </div>
                <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Giao tiếp bằng chữ tự nhiên
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Tôn trọng người hướng nội, thành viên LGBTQ+, người khiếm thính hoặc câm giao tiếp tự nhiên qua văn bản, cùng các vòng tròn Role-play an toàn.
                </p>
              </div>

              <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-2">
                <div className="text-xs text-neutral-400 dark:text-neutral-500">
                  03 · AI Intent Graph
                </div>
                <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Kết nối theo ý định thật
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  AI Assistant lắng nghe nhu cầu trò chuyện hiện tại của bạn để gợi ý người đồng điệu thay vì ghép cặp theo ngoại hình hay độ nổi tiếng.
                </p>
              </div>

              <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-2">
                <div className="text-xs text-neutral-400 dark:text-neutral-500">
                  04 · Minh bạch dữ liệu
                </div>
                <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Tôn trọng quyền riêng tư
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Xây dựng theo định hướng bảo vệ dữ liệu cá nhân tại Việt Nam. Bạn luôn có quyền xem lại chấp thuận pháp lý và yêu cầu xóa dữ liệu.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* CONTACT PAGE */}
        {activeRoute === 'contact' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500">
                  Liên hệ ANDRENNA · Made in Vietnam 🇻🇳
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                  Chúng tôi luôn lắng nghe bạn
                </h1>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Dù bạn cần hỗ trợ tài khoản, thực hiện quyền xóa dữ liệu cá nhân, báo cáo nội dung không an toàn hay gửi khiếu nại bản quyền, hãy chọn kênh phù hợp bên dưới.
                </p>
              </div>

              <div className="space-y-3">
                <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-1">
                  <div className="text-xs text-neutral-400 dark:text-neutral-500 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Hỗ trợ chung & Cộng đồng</span>
                  </div>
                  <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                    hello@andrenna.vn
                  </div>
                </div>

                <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-1">
                  <div className="text-xs text-neutral-400 dark:text-neutral-500">
                    Quyền riêng tư, Xóa dữ liệu & DMCA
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
                  Gửi yêu cầu trực tiếp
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
                      Tên của bạn
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Minh Anh"
                      className="w-full min-h-[46px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1.5"
                    >
                      Email nhận phản hồi
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="ban@example.com"
                      className="w-full min-h-[46px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    Chủ đề
                  </label>
                  <select
                    id="contact-topic"
                    value={contactTopic}
                    onChange={(e) => setContactTopic(e.target.value)}
                    className="w-full min-h-[46px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  >
                    {INQUIRY_TOPICS.map((topic) => (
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
                    Nội dung chi tiết
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Mô tả điều bạn cần hỗ trợ hoặc phản ánh..."
                    className="w-full rounded-2xl bg-white dark:bg-[#222222] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Gửi yêu cầu</span>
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
