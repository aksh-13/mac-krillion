/** The diver: a grumpy grey eagle in maroon overalls and a headlamp. Original art, not McMaster's mascot. */
export function Eagle({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 180" aria-hidden="true">
      <g className="tail">
      <path d="M98 142l44 4-12 8 10 9-17 0 3 10-32-14z" fill="#6c686a"/>
      <path d="M110 150l20 2M108 157l18 7" stroke="#4f4b4d" strokeWidth="3"/>
      </g>
      <path d="M52 150h16v14H52zM86 150h16v14H86z" fill="#6c686a"/>
      <path d="M40 174c-3-9 6-13 14-14h15v14zM84 174v-14h15c8 1 17 5 14 14z" fill="#7a003c"/>
      <path d="M38 172h32v5H38zM83 172h32v5H83z" fill="#fff"/>
      <path d="M54 163l7 4M59 161l6 4M99 163l-7 4M94 161l-6 4" stroke="#fff" strokeWidth="2.500"/>
      <path d="M46 102c-8 18-8 36-2 52h64c6-16 6-34-2-52z" fill="#fdbf57"/>
      <path d="M52 122h48l5 34H80l-4-8-4 8H47z" fill="#7a003c"/>
      <path d="M56 102l3 24M96 102l-3 24" stroke="#7a003c" strokeWidth="8"/>
      <circle cx="59" cy="126" r="4" fill="#fff3b0"/>
      <circle cx="93" cy="126" r="4" fill="#fff3b0"/>
      <rect x="65" y="129" width="22" height="13" rx="3" fill="#930a4c"/>
      <g className="arm-l">
      <path d="M48 104c-16 4-26 16-30 30l-6 2 5 5-6 5 8 2-3 7 8-1 3 7 7-6 7 3 1-9c5-10 10-20 14-32z" fill="#8f8b8c"/>
      <path d="M34 122l-6 10M39 130l-6 11M29 140l-4 8" stroke="#6c686a" strokeWidth="3" strokeLinecap="round"/>
      </g>
      <g className="arm-r">
      <g transform="translate(152 0) scale(-1 1)">
      <path d="M48 104c-16 4-26 16-30 30l-6 2 5 5-6 5 8 2-3 7 8-1 3 7 7-6 7 3 1-9c5-10 10-20 14-32z" fill="#6c686a"/>
      <path d="M34 122l-6 10M39 130l-6 11M29 140l-4 8" stroke="#4f4b4d" strokeWidth="3" strokeLinecap="round"/>
      </g>
      </g>
      <path d="M78 14c25 0 40 17 40 40 0 9-1 16-4 22l6 6-9 2 3 9-10-1-1 10-10-5-6 9-8-7-8 7-6-9-10 5-1-10-10 1 3-9-9-2 6-6c-3-6-4-13-4-22 0-23 15-40 38-40z" fill="#8f8b8c"/>
      <path d="M58 22l2-13 9 7 6-13 7 12 10-7-1 13z" fill="#8f8b8c"/>
      <path d="M98 34l7 6M103 46l7 5M104 60l7 3M50 28l-5 7M66 96l3 7M90 95l-2 8" stroke="#b5b1b1" strokeWidth="3" strokeLinecap="round"/>
      <path d="M108 74l-6 8M46 76l5 8" stroke="#6c686a" strokeWidth="3" strokeLinecap="round"/>
      <g className="eyes">
      <circle cx="54" cy="49" r="8.5" fill="#fff"/>
      <circle cx="88" cy="49" r="8.5" fill="#fff"/>
      <circle cx="55" cy="50.5" r="4.675000000000001" fill="#120d0f"/>
      <circle cx="87" cy="50.5" r="4.675000000000001" fill="#120d0f"/>
      </g>
      <path d="M42 35l23 9M102 35l-23 9" stroke="#3d393b" strokeWidth="7" strokeLinecap="round"/>
      <path d="M50 72c4 16 12 24 22 24 9 0 16-8 18-22z" fill="#e5a23a"/>
      <path d="M50 72c5 10 12 16 21 16 8 0 14-6 17-14z" fill="#5a0f1e"/>
      <path d="M58 82c6-6 18-6 23 0-3 4-7 6-11 6-5 0-9-2-12-6z" fill="#d9536a"/>
      <path d="M71 50c14-2 24 10 22 25-14-3-28-2-34 2-4 4-6 9-10 13-7-6-9-15-6-23 4-10 15-16 28-17z" fill="#fdbf57"/>
      <path d="M71 55c-10 1-18 6-22 13" fill="none" stroke="#ffe0a3" strokeWidth="5" strokeLinecap="round"/>
      <path d="M62 65l6-2M80 64l5 2" stroke="#8a5a14" strokeWidth="3" strokeLinecap="round"/>
      <path d="M41 33q37-21 74 0" fill="none" stroke="#7a003c" strokeWidth="8"/>
      <circle cx="78" cy="22" r="11" fill="#495965"/>
      <circle cx="78" cy="22" r="7.5" fill="#fffbe0"/>
    </svg>
  );
}
