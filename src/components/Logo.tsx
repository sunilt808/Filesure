export function Logo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="10" fill="#0f6b66" />
      <path
        d="M13 8.5h10.5L29 14v15.5a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2v-19a2 2 0 0 1 2-2Z"
        fill="#ffffff"
      />
      <path d="M23.5 8.5V14H29Z" fill="#99e5dd" />
      <rect x="14" y="23" width="3" height="5" rx="0.75" fill="#0f6b66" />
      <rect x="18.5" y="20" width="3" height="8" rx="0.75" fill="#0f6b66" />
      <rect x="23" y="16.5" width="3" height="11.5" rx="0.75" fill="#0f6b66" />
    </svg>
  )
}
