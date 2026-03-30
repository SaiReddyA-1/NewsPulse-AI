"use client";

export function LogoIcon({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Brain outline - left hemisphere */}
      <path
        d="M20 6C14.5 6 10 10 10 15.5C10 17.5 10.5 19 11.5 20.5C10.5 22 10 23.5 10 25.5C10 30 13.5 34 18 34.5V34.5"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"
      />
      {/* Brain outline - right hemisphere */}
      <path
        d="M20 6C25.5 6 30 10 30 15.5C30 17.5 29.5 19 28.5 20.5C29.5 22 30 23.5 30 25.5C30 30 26.5 34 22 34.5V34.5"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"
      />
      {/* Center line */}
      <path d="M20 6V12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      {/* Brain folds - left */}
      <path d="M14 14C16 14 17.5 15 18 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d="M13 24C15 23 17 23.5 18 25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      {/* Brain folds - right */}
      <path d="M26 14C24 14 22.5 15 22 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d="M27 24C25 23 23 23.5 22 25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      {/* Pulse/heartbeat line through the brain */}
      <path
        d="M6 20.5H12L14 16L17 25L20 14L23 25L26 16L28 20.5H34"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"
        opacity="0.9"
      />
    </svg>
  );
}

export function LogoText({ className = "" }: { className?: string }) {
  return (
    <span className={`text-xl font-bold text-[var(--text-primary)] ${className}`}>
      News<span className="text-[var(--primary)]">Pulse</span>{" "}
      <span className="text-[var(--primary)]">AI</span>
    </span>
  );
}

export default function Logo({ iconClass, textClass }: { iconClass?: string; textClass?: string }) {
  return (
    <div className="flex items-center gap-2">
      <LogoIcon className={iconClass || "w-8 h-8 text-[var(--primary)]"} />
      <LogoText className={textClass} />
    </div>
  );
}
