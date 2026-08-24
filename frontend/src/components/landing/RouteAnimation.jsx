const RouteAnimation = () => (
  <svg viewBox="0 0 640 320" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 'auto' }} role="img" aria-label="Animated route from pickup to delivery">
    <defs>
      <linearGradient id="routeFade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="var(--color-teal)" />
        <stop offset="100%" stopColor="var(--color-accent)" />
      </linearGradient>
    </defs>

    {/* faint static base path */}
    <path
      d="M 70 240 C 160 240, 180 90, 300 100 C 420 110, 440 220, 570 90"
      stroke="var(--color-border)"
      strokeWidth="3"
      strokeDasharray="2 10"
      strokeLinecap="round"
    />

    {/* animated gradient overlay tracing the same path */}
    <path
      d="M 70 240 C 160 240, 180 90, 300 100 C 420 110, 440 220, 570 90"
      stroke="url(#routeFade)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeDasharray="12 950"
      opacity="0.9"
    >
      <animate attributeName="stroke-dashoffset" from="0" to="-1400" dur="6s" repeatCount="indefinite" />
    </path>

    {/* moving parcel node */}
    <circle r="7" fill="var(--color-accent)">
      <animateMotion
        dur="4.5s"
        repeatCount="indefinite"
        path="M 70 240 C 160 240, 180 90, 300 100 C 420 110, 440 220, 570 90"
      />
    </circle>

    {/* pickup pin */}
    <g transform="translate(70,240)">
      <circle r="16" fill="var(--color-surface)" stroke="var(--color-teal)" strokeWidth="2.5" />
      <circle r="5" fill="var(--color-teal)" />
      <circle r="16" fill="none" stroke="var(--color-teal)" strokeWidth="2" opacity="0.5">
        <animate attributeName="r" values="10;26" dur="2.4s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.5;0" dur="2.4s" repeatCount="indefinite" />
      </circle>
      <text y="40" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="12" fill="var(--color-text-muted)">PICKUP</text>
    </g>

    {/* drop pin */}
    <g transform="translate(570,90)">
      <circle r="16" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="2.5" />
      <circle r="5" fill="var(--color-accent)" />
      <circle r="16" fill="none" stroke="var(--color-accent)" strokeWidth="2" opacity="0.5">
        <animate attributeName="r" values="10;26" dur="2.4s" begin="1.2s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.5;0" dur="2.4s" begin="1.2s" repeatCount="indefinite" />
      </circle>
      <text y="-24" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="12" fill="var(--color-text-muted)">DELIVERED</text>
    </g>
  </svg>
);

export default RouteAnimation;