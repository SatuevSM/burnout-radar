export default function Logo({ size = 30 }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="26" fill="none" stroke="#e63946" strokeWidth="5" />
        <circle cx="32" cy="32" r="17" fill="none" stroke="#f4a259" strokeWidth="5" />
        <circle cx="32" cy="32" r="7.5" fill="#3f8f8b" />
        <path d="M32 32 L58 32" stroke="#f3ece4" strokeWidth="2" className="logo-sweep" />
      </svg>
      <span className="logo-word">Burnout<b>Radar</b></span>
    </span>
  )
}
