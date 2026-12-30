export function Logo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="10" fill="#0f6b66" />
      <path
        d="M12 8.5h11l6 6v16a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2v-20a2 2 0 0 1 2-2Z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M23 8.5v6h6" fill="none" stroke="#99e5dd" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="15" cy="24.5" r="2" fill="#99e5dd" />
      <circle cx="20" cy="20.5" r="2" fill="#ffffff" />
      <path
        d="M15 24.5 20 20.5 25.5 23.5"
        fill="none"
        stroke="#99e5dd"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22.5 16.5 24.5 18.5 28 14.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
