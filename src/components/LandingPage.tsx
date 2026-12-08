import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { MinimalArt } from './MinimalArt';
import { MinimalFooter, type InfoRoute } from './MinimalFooter';
import { ThemeSwitcher } from './ThemeSwitcher';

interface LandingPageProps {
  onStartSignUp: () => void;
  onStartSignIn: () => void;
  onOpenInfo: (route: InfoRoute) => void;
}

const HIGHLIGHTS = [
  {
    index: '01',
    title: 'Chia sẻ thường ngày',
    description:
      'Chia sẻ khoảnh khắc thường ngày qua Stories 12 giờ nhẹ nhàng. Không lượt thích, không đếm lượt xem, không áp lực thể hiện.',
    art: 0 as const,
  },
  {
    index: '02',
    title: 'Khám phá mọi người',
    description:
      'Khám phá những con người cùng tần số trên bảng thẻ tự nhiên lấy cảm hứng từ Pinterest, đọc chậm và kết nối thật.',
    art: 2 as const,
  },
  {
    index: '03',
    title: 'Role-play',
    description:
      'Thực hành những cuộc trò chuyện khó nói, luyện từ chối khéo hay tập mở lời trong không gian văn bản an toàn.',
    art: 3 as const,
  },
  {
    index: '04',
    title: 'Cộng đồng',
    description:
      'Những vòng tròn dịu nhẹ dành riêng cho người hướng nội, LGBTQ+, người khiếm thính / câm và những cú đêm thích bình yên.',
    art: 1 as const,
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartSignUp,
  onStartSignIn,
  onOpenInfo,
}) => {
  return (
    <div className="min-h-screen w-full bg-white dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F5F5F5]">
      {/* Floating Minimal Top Actions */}
      <div className="fixed top-5 left-5 right-5 md:left-10 md:right-10 z-30 flex items-center justify-between pointer-events-none">
        <span className="pointer-events-auto font-display text-base md:text-lg font-bold tracking-[0.14em] uppercase text-[#111111] dark:text-[#F5F5F5] bg-white/85 dark:bg-[#0B0B0B]/85 backdrop-blur-sm px-3 py-1.5 rounded-full">
          ANDRENNA
        </span>

        <div className="pointer-events-auto flex items-center gap-2">
          <ThemeSwitcher variant="icon" />
          <button
            type="button"
            onClick={onStartSignIn}
            className="min-h-[42px] px-4 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs sm:text-sm font-medium text-[#111111] dark:text-[#F5F5F5] transition-colors whitespace-nowrap cursor-pointer"
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={onStartSignUp}
            className="min-h-[42px] px-5 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-xs sm:text-sm font-medium text-white dark:text-[#111111] transition-colors whitespace-nowrap cursor-pointer"
          >
            Bắt đầu ngay
          </button>
        </div>
      </div>

      {/* Main Editorial Content */}
      <main className="w-full max-w-6xl mx-auto px-5 sm:px-10 pt-28 pb-20 space-y-24 md:space-y-32">
        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-7">
            <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500 tracking-wide">
              Mạng xã hội không newsfeed · Ưu tiên giao tiếp bằng chữ
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight leading-[1.06] text-[#111111] dark:text-[#F5F5F5]">
              Nơi chia sẻ cuộc sống, Role-play và kết nối đúng tần số.
            </h1>

            <p className="text-base sm:text-lg text-neutral-500 dark:text-neutral-400 leading-relaxed max-w-xl">
              ANDRENNA được tạo ra cho những tâm hồn cần sự yên tĩnh—nơi bạn thoải mái
              là chính mình, khám phá cộng đồng an toàn và trò chuyện 1-1 không áp lực.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onStartSignUp}
                className="min-h-[50px] px-7 py-3 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Bắt đầu ngay</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onStartSignIn}
                className="min-h-[50px] px-6 py-3 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-[#111111] dark:text-[#F5F5F5] text-sm font-medium transition-colors cursor-pointer"
              >
                Đăng nhập
              </button>
            </div>
          </div>

          {/* Right Abstract Visual Anchor */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl overflow-hidden bg-[#F7F7F7] dark:bg-[#161616] p-6 sm:p-8 space-y-5">
              <div className="overflow-hidden rounded-2xl">
                <MinimalArt variant={1} />
              </div>
              <div className="space-y-2">
                <div className="text-xs text-neutral-400 dark:text-neutral-500">
                  AI Assistant
                </div>
                <p className="font-display text-xl font-medium text-[#111111] dark:text-[#F5F5F5] leading-snug">
                  Tâm sự nhẹ nhàng, để AI hiểu điều bạn đang tìm và gợi ý người đồng điệu.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Experiences Editorial Grid */}
        <section className="space-y-10">
          <div className="max-w-xl space-y-2">
            <div className="text-xs text-neutral-400 dark:text-neutral-500">
              Trải nghiệm cốt lõi
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
              Ít giao diện hơn, nhiều kết nối thật hơn.
            </h2>
          </div>

          <div className="columns-1 sm:columns-2 gap-6">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.index}
                className="break-inside-avoid mb-6 rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 sm:p-8 space-y-4"
              >
                <div className="flex items-center justify-between text-xs text-neutral-400 dark:text-neutral-500 font-mono-tabular">
                  <span>{item.index}</span>
                </div>
                <div className="overflow-hidden rounded-2xl">
                  <MinimalArt variant={item.art} />
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  {item.title}
                </h3>
                <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}

            {/* 5th Card: AI Assistant Highlight */}
            <div className="break-inside-avoid mb-6 rounded-3xl bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] p-6 sm:p-8 space-y-4">
              <div className="text-xs text-neutral-400 dark:text-neutral-500 font-mono-tabular">
                05
              </div>
              <h3 className="font-display text-2xl font-semibold">
                AI Assistant & Kết nối Intent
              </h3>
              <p className="text-sm sm:text-base text-neutral-300 dark:text-neutral-600 leading-relaxed">
                Không cần điền hồ sơ phô trương. Chỉ cần viết ra cảm xúc hiện tại bằng tiếng Việt hoặc tiếng Anh, AI Assistant sẽ lắng nghe và kết nối bạn với những người đang cùng tần số.
              </p>
              <button
                type="button"
                onClick={onStartSignUp}
                className="pt-2 inline-flex items-center gap-1.5 text-sm font-medium text-white dark:text-[#111111] hover:text-neutral-300 dark:hover:text-neutral-600 transition-colors cursor-pointer"
              >
                <span>Tạo không gian của bạn</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Quiet Closing CTA */}
        <section className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-8 sm:p-14 text-center space-y-6">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5] max-w-xl mx-auto">
            Sẵn sàng cho một góc nhỏ bình yên trên mạng?
          </h2>
          <p className="text-sm sm:text-base text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            Tham gia ANDRENNA trong vài bước ngắn gọn—không thuật toán gây nghiện, không tiếng ồn.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStartSignUp}
              className="min-h-[48px] px-7 py-3 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Bắt đầu ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onStartSignIn}
              className="min-h-[48px] px-6 py-3 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] text-[#111111] dark:text-[#F5F5F5] text-sm font-medium transition-colors cursor-pointer"
            >
              Đã có tài khoản? Đăng nhập
            </button>
          </div>
        </section>

        {/* Made in Vietnam Footer */}
        <MinimalFooter onOpenInfo={onOpenInfo} />
      </main>
    </div>
  );
};
