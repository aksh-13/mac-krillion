/** The diver: a black squirrel in a maroon hazmat suit. Original art, not McMaster's mascot. */
export function Squirrel({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 180" aria-hidden="true">
      <g className="tail">
        <path d="M108 146c34 4 46-22 40-50-5-24-26-30-34-15-6 12 6 18 5 32-1 11-8 17-18 18z" fill="#2b2527" />
        <path d="M118 134c17-2 22-17 18-33-3-11-11-14-14-9" fill="none" stroke="#574c4f" strokeWidth="5" strokeLinecap="round" />
      </g>
      <rect x="93" y="96" width="21" height="44" rx="9" fill="#fdbf57" />
      <rect x="98" y="88" width="10" height="11" rx="3" fill="#495965" />
      <path d="M50 158c-3 9-5 14-2 16h20c3-3 1-9 0-16zM84 158c-1 7-3 13 0 16h20c3-2 1-7-2-16z" fill="#2c0a19" />
      <path d="M46 104c-9 22-9 48 0 58h60c9-10 9-36 0-58z" fill="#7a003c" />
      <path d="M47 143h58" stroke="#fdbf57" strokeWidth="6" />
      <path className="arm-l" d="M49 108c-15 6-23 17-26 30" fill="none" stroke="#7a003c" strokeWidth="15" strokeLinecap="round" />
      <path className="arm-r" d="M102 108c13 8 18 18 19 32" fill="none" stroke="#930a4c" strokeWidth="15" strokeLinecap="round" />
      <circle cx="22" cy="141" r="8" fill="#2c0a19" />
      <circle cx="121" cy="143" r="8" fill="#2c0a19" />
      <g transform="translate(76 122)">
        <circle r="11" fill="#fdbf57" />
        <circle r="2.4" fill="#2c0a19" />
        {[0, 120, 240].map((a) => (
          <path key={a} transform={`rotate(${a})`} d="M-2.3-4 -4.6-8A9 9 0 0 1 4.6-8L2.3-4A4.600 4.600 0 0 0-2.300-4z" fill="#2c0a19" />
        ))}
      </g>
      <circle cx="76" cy="58" r="47" fill="#7a003c" />
      <circle cx="76" cy="60" r="38" fill="#cfe9f3" />
      <path d="M52 42 55 20l16 14zM100 42 97 20 81 34z" fill="#2b2527" />
      <path d="M57 35l1-8 7 7zM95 35l-1-8-7 7z" fill="#8d6c70" />
      <ellipse cx="76" cy="63" rx="29" ry="26" fill="#2b2527" />
      <ellipse cx="76" cy="75" rx="15" ry="11" fill="#574c4f" />
      <g className="eyes">
      <circle cx="64" cy="59" r="7.500" fill="#fff" />
      <circle cx="88" cy="59" r="7.500" fill="#fff" />
      <circle cx="65" cy="60.500" r="4" fill="#120d0f" />
      <circle cx="87" cy="60.500" r="4" fill="#120d0f" />
      </g>
      <path d="M72 70h8l-4 5z" fill="#120d0f" />
      <path d="M73 78h6v6h-6z" fill="#fff" />
      <path d="M46 48c4-10 11-16 20-19" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".85" />
    </svg>
  );
}
