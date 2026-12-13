// Logo B animé (T, sablier, ME, SERIES), repris des maquettes.
// tone="dark" : lettres brunes et sable bordeaux (fond clair) ; tone="light" : lettres blanches et sable or (fond sombre).
interface LogoProps {
  tone?: 'dark' | 'light'
  width?: number
  /** Texte lu par les lecteurs d'écran ; sans texte, le logo est décoratif. */
  label?: string
}

export function Logo({ tone = 'dark', width = 100, label }: LogoProps) {
  const ink = tone === 'dark' ? '#3B2317' : '#FFFFFF'
  const sand = tone === 'dark' ? '#7A1F35' : '#E3C07A'
  const height = Math.round((width * 122) / 250)
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }

  return (
    <svg {...a11y} width={width} height={height} viewBox="40 24 250 122">
      <text
        className="lg-t"
        x="96"
        y="104"
        textAnchor="end"
        fontFamily="Playfair Display, Georgia, serif"
        fontWeight="700"
        fontSize="88"
        fill={ink}
      >
        T
      </text>
      <g className="lg-glass">
        <path d="M104 40H138M104 106H138" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        <path
          d="M108 42C108 62 118 68 121 73C118 78 108 84 108 104M134 42C134 62 124 68 121 73C124 78 134 84 134 104"
          fill="none"
          stroke={ink}
          strokeWidth="3"
        />
        <path className="lg-top" d="M111 50H131C129 60 124 64 121 68C118 64 113 60 111 50Z" fill={sand} />
        <path className="lg-stream" d="M121 72V96" stroke={sand} strokeWidth="1.8" strokeDasharray="2 3" />
        <path className="lg-bot" d="M110 103C114 94 128 94 132 103Z" fill={sand} />
      </g>
      <text
        className="lg-me"
        x="146"
        y="104"
        fontFamily="Playfair Display, Georgia, serif"
        fontWeight="700"
        fontSize="88"
        fill={ink}
      >
        ME
      </text>
      <text
        className="lg-series"
        x="200"
        y="140"
        textAnchor="middle"
        fontFamily="Playfair Display, Georgia, serif"
        fontWeight="700"
        fontSize="24"
        letterSpacing="9"
        fill={sand}
      >
        SERIES
      </text>
    </svg>
  )
}
