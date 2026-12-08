import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Feather, LayoutGrid, Users, Waypoints, X } from 'lucide-react';
import { MinimalArt } from './MinimalArt';

interface OnboardingModalProps {
  displayName: string;
  onComplete: () => void;
}

const ONBOARDING_STEPS = [
  {
    step: '01',
    title: 'Chào mừng đến với ANDRENNA',
    description:
      'Một mạng xã hội tối giản không có newsfeed gây nhiễu, không lượt thích hay số người theo dõi. Mọi kết nối ở đây đều diễn ra nhẹ nhàng bằng chữ và theo nhịp độ của riêng bạn.',
    icon: LayoutGrid,
    art: 0 as const,
  },
  {
    step: '02',
    title: 'Stories 12h, Khám phá & Cộng đồng',
    description:
      'Chia sẻ một Story ngắn tồn tại trong 12 giờ rồi biến mất dịu dàng, lướt bảng thẻ tự nhiên như Pinterest và tham gia các vòng tròn Cộng đồng an toàn.',
    icon: Users,
    art: 2 as const,
  },
  {
    step: '03',
    title: 'Intent & Kết nối cùng tần số',
    description:
      'Không cần giới thiệu bản thân rườm rà. Hãy nói với ANDRENNA điều bạn đang tìm kiếm hoặc cảm thấy—Intent Graph sẽ gợi ý những người phù hợp để nhắn tin 1-1.',
    icon: Waypoints,
    art: 1 as const,
  },
  {
    step: '04',
    title: 'Role-play & AI Assistant',
    description:
      'Tâm sự bất cứ lúc nào cùng AI Assistant bằng tiếng Việt hoặc tiếng Anh, hoặc luyện tập giao tiếp qua các kịch bản Role-play nhẹ nhàng trước khi trò chuyện thật.',
    icon: Feather,
    art: 3 as const,
  },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  displayName,
  onComplete,
}) => {
  const [index, setIndex] = useState(0);
  const current = ONBOARDING_STEPS[index];
  const Icon = current.icon;
  const isLast = index === ONBOARDING_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 dark:bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Hướng dẫn làm quen ANDRENNA"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#141414] rounded-t-3xl sm:rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
            Hướng dẫn lần đầu · {index + 1} / {ONBOARDING_STEPS.length}
          </span>
          <button
            type="button"
            onClick={onComplete}
            className="text-xs font-medium text-neutral-400 dark:text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Bỏ qua</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl">
          <MinimalArt variant={current.art} />
        </div>

        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <Icon className="w-4 h-4 text-[#111111] dark:text-[#F5F5F5]" />
            <span>
              {index === 0 ? `Chào ${displayName}` : `Bước ${current.step}`}
            </span>
          </div>

          <h2 className="font-display text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
            {current.title}
          </h2>

          <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {current.description}
          </p>
        </div>

        {/* Step dots */}
        <div className="grid grid-cols-4 gap-1.5">
          {ONBOARDING_STEPS.map((s, i) => (
            <div
              key={s.step}
              className={`h-1 rounded-full transition-colors ${
                i <= index
                  ? 'bg-[#111111] dark:bg-[#F5F5F5]'
                  : 'bg-[#EAEAEA] dark:bg-[#262626]'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          {index > 0 ? (
            <button
              type="button"
              onClick={() => setIndex((i) => i - 1)}
              className="min-h-[46px] px-4 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-sm font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="min-h-[46px] px-4 py-2 rounded-full text-sm text-neutral-400 dark:text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
            >
              Bỏ qua hướng dẫn
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                onComplete();
              } else {
                setIndex((i) => i + 1);
              }
            }}
            className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{isLast ? 'Bắt đầu khám phá' : 'Tiếp theo'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
