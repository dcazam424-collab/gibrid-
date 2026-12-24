export function StethoscopeMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4.5 3v5a4.5 4.5 0 0 0 9 0V3" />
      <path d="M3 3h3" />
      <path d="M12 3h3" />
      <path d="M9 12.5V15a5 5 0 0 0 10 0v-2" />
      <circle cx="19" cy="10.5" r="2.5" />
    </svg>
  );
}

export function GibridLogoMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="8" className="fill-[#2F7D5D]/12 dark:fill-[#57B68E]/15" />
      <path
        d="M13 8h6M14 8v5.2l-4.2 7.4A2.5 2.5 0 0 0 12 24h8a2.5 2.5 0 0 0 2.2-3.4L18 13.2V8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-[#2F7D5D] dark:text-[#57B68E]"
      />
      <path
        d="M10.7 19h10.6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="text-[#2F7D5D] dark:text-[#57B68E]"
      />
      <circle cx="14.5" cy="21.2" r="1" className="fill-[#1E6F8C] dark:fill-[#65B4D1]" />
      <circle cx="18" cy="20.4" r="0.85" className="fill-[#C58A17] dark:fill-[#F2BE4A]" />
    </svg>
  );
}
