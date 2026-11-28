// Small inline icon set used by the table UI only.
// All icons inherit currentColor so they can be themed per button.

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  viewBox: '0 0 24 24',
  'aria-hidden': 'true',
}

export function IconEye({ className = '' }) {
  return (
    <svg {...base} className={className}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  )
}

export function IconEyeOff({ className = '' }) {
  return (
    <svg {...base} className={className}>
      <path d="M4 4l16 16" />
      <path d="M9.6 5.9A10.9 10.9 0 0112 5.5c6 0 9.5 6.5 9.5 6.5a17.7 17.7 0 01-2.9 3.7" />
      <path d="M6.1 8.2A17.3 17.3 0 002.5 12S6 18.5 12 18.5c1.3 0 2.5-.3 3.6-.8" />
      <path d="M9.8 9.8a3 3 0 004.4 4.4" />
    </svg>
  )
}
