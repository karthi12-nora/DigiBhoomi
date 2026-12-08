export function DigiBhoomiLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#14532D" />
        <path
          d="M8 10.5H15.5V16H8V10.5ZM16.5 10.5H24V14.5H16.5V10.5ZM8 17H13.5V22H8V17ZM14.5 15.5H24V22H14.5V15.5Z"
          stroke="#DCFCE7"
          strokeWidth="1.4"
        />
        <circle cx="21" cy="19" r="3" fill="#4ADE80" />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-slate-900">DigiBhoomi</span>
    </span>
  );
}
