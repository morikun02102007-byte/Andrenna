import React from 'react';

interface MinimalArtProps {
  variant: 0 | 1 | 2 | 3;
}

export const MinimalArt: React.FC<MinimalArtProps> = ({ variant }) => {
  if (variant === 0) {
    return (
      <svg
        viewBox="0 0 320 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto block"
        aria-hidden="true"
      >
        <rect width="320" height="200" rx="20" className="fill-[#EFEFEF] dark:fill-[#1F1F1F]" />
        <circle cx="160" cy="100" r="54" className="stroke-[#111111] dark:stroke-[#F5F5F5]" strokeWidth="1.5" />
        <circle cx="160" cy="100" r="24" className="fill-[#111111] dark:fill-[#F5F5F5]" />
        <path
          d="M56 100H106M214 100H264"
          className="stroke-[#111111] dark:stroke-[#F5F5F5]"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg
        viewBox="0 0 320 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto block"
        aria-hidden="true"
      >
        <rect width="320" height="240" rx="20" className="fill-[#111111] dark:fill-[#1A1A1A]" />
        <path
          d="M84 180C84 120 130 74 190 74C214 74 236 81 252 94"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="190" cy="144" r="32" stroke="#737373" strokeWidth="1.5" />
        <circle cx="118" cy="96" r="8" fill="#FFFFFF" />
      </svg>
    );
  }
  if (variant === 2) {
    return (
      <svg
        viewBox="0 0 320 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto block"
        aria-hidden="true"
      >
        <rect width="320" height="180" rx="20" className="fill-[#F1F1F1] dark:fill-[#1F1F1F]" />
        <rect x="64" y="42" width="84" height="96" rx="42" className="fill-[#E2E2E2] dark:fill-[#2B2B2B]" />
        <rect
          x="172"
          y="42"
          width="84"
          height="96"
          rx="42"
          className="stroke-[#111111] dark:stroke-[#F5F5F5]"
          strokeWidth="1.5"
        />
        <circle cx="214" cy="90" r="6" className="fill-[#111111] dark:fill-[#F5F5F5]" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 320 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto block"
      aria-hidden="true"
    >
      <rect width="320" height="220" rx="20" className="fill-[#EDEDED] dark:fill-[#1F1F1F]" />
      <path
        d="M60 165C95 110 130 110 160 138C190 166 225 90 260 60"
        className="stroke-[#111111] dark:stroke-[#F5F5F5]"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="260" cy="60" r="7" className="fill-[#111111] dark:fill-[#F5F5F5]" />
      <circle cx="60" cy="165" r="5" fill="#737373" />
    </svg>
  );
};
