import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { useTheme, type ThemeMode } from '../lib/theme';

interface ThemeSwitcherProps {
  variant?: 'segmented' | 'icon';
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  variant = 'segmented',
}) => {
  const { theme, setTheme, cycleTheme } = useTheme();
  const { t } = useLanguage();

  const themeOptions: Array<{
    mode: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { mode: 'light', label: t.theme.light, icon: Sun },
    { mode: 'dark', label: t.theme.dark, icon: Moon },
    { mode: 'system', label: t.theme.system, icon: Monitor },
  ];

  if (variant === 'icon') {
    const current =
      themeOptions.find((opt) => opt.mode === theme) || themeOptions[2];
    const Icon = current.icon;

    return (
      <button
        type="button"
        onClick={cycleTheme}
        title={`${t.theme.tooltipPrefix}: ${current.label}`}
        aria-label={`${t.theme.tooltipPrefix}: ${current.label}`}
        className="w-10 h-10 rounded-full bg-[#F4F4F4] hover:bg-[#E8E8E8] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
      >
        <Icon className="w-4 h-4" />
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={t.nav.themeMode}
      className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] p-1"
    >
      {themeOptions.map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.mode;
        return (
          <button
            key={opt.mode}
            type="button"
            onClick={() => setTheme(opt.mode)}
            aria-pressed={active}
            className={`min-h-[34px] px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active
                ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                : 'text-neutral-600 hover:text-[#111111] dark:text-neutral-400 dark:hover:text-[#F5F5F5]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
