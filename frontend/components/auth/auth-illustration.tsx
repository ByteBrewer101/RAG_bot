import type { SVGProps } from "react";

type AuthIllustrationProps = SVGProps<SVGSVGElement> & {
  title?: string;
};

/**
 * Decorative authentication illustration (inline SVG).
 * Palette-aligned: uses Convox sage/golden tones instead of purple.
 */
export function AuthIllustration({
  title = "Secure authentication illustration",
  className,
  ...props
}: AuthIllustrationProps) {
  return (
    <svg
      viewBox="0 0 720 720"
      role="img"
      aria-label={title}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <defs>
        <linearGradient id="auth-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ADB993" />
          <stop offset="45%" stopColor="#949D6A" />
          <stop offset="100%" stopColor="#7E8A5B" />
        </linearGradient>
        <linearGradient id="auth-bg-soft" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D0D38F" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F6CA83" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id="phone-screen" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FCFAF2" />
          <stop offset="100%" stopColor="#F1EEDC" />
        </linearGradient>
        <linearGradient id="jacket" x1="0%" y1="0%" x2="30%" y2="100%">
          <stop offset="0%" stopColor="#F8D89A" />
          <stop offset="100%" stopColor="#F0BE63" />
        </linearGradient>
        <linearGradient id="jacket-shadow" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E3A94D" />
          <stop offset="100%" stopColor="#D79545" />
        </linearGradient>
        <filter id="soft-shadow" x="-10%" y="-10%" width="140%" height="150%">
          <feDropShadow dx="0" dy="18" stdDeviation="14" floodColor="#3B422D" floodOpacity="0.22" />
        </filter>
        <filter id="float-shadow" x="-10%" y="-10%" width="140%" height="160%">
          <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#3B422D" floodOpacity="0.18" />
        </filter>
        <filter id="phone-shadow" x="-15%" y="-10%" width="150%" height="140%">
          <feDropShadow dx="10" dy="22" stdDeviation="16" floodColor="#2E3528" floodOpacity="0.28" />
        </filter>
        <pattern id="scan-lines" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="transparent" />
          <circle cx="1" cy="1" r="0.7" fill="#949D6A" fillOpacity="0.18" />
        </pattern>
      </defs>

      {/* Background */}
      <rect width="720" height="720" rx="0" fill="url(#auth-bg)" />
      <ellipse cx="560" cy="120" rx="260" ry="200" fill="url(#auth-bg-soft)" />
      <ellipse cx="120" cy="620" rx="260" ry="220" fill="#6F7A55" fillOpacity="0.35" />
      <circle cx="590" cy="560" r="170" fill="#D0D38F" fillOpacity="0.12" />
      <circle cx="110" cy="140" r="130" fill="#F6CA83" fillOpacity="0.12" />

      {/* Decorative dots */}
      <g fill="#F7F4EA" fillOpacity="0.35">
        <circle cx="612" cy="170" r="3" />
        <circle cx="640" cy="196" r="2.5" />
        <circle cx="586" cy="210" r="2" />
        <circle cx="84" cy="500" r="3" />
        <circle cx="110" cy="534" r="2" />
        <circle cx="642" cy="470" r="2.5" />
      </g>

      {/* Clouds */}
      <g filter="url(#soft-shadow)">
        <g fill="#F7F4EA" fillOpacity="0.92">
          <path d="M-20 78 C 30 78, 35 30, 95 36 C 130 10, 190 18, 206 58 C 248 52, 276 78, 262 108 L -20 108 Z" />
          <path d="M470 0 L 740 0 L 740 86 C 700 96, 676 74, 640 78 C 610 48, 560 48, 536 74 C 492 66, 462 92, 470 118 L 420 118 C 412 84, 438 58, 470 56 Z" />
          <path d="M-20 720 L -20 610 C 22 604, 48 628, 84 622 C 118 586, 176 588, 200 626 C 246 618, 274 650, 258 690 L 258 720 Z" />
          <path d="M520 720 C 510 676, 544 646, 590 652 C 624 616, 690 624, 708 664 C 740 660, 760 690, 748 720 Z" />
        </g>
      </g>

      {/* Ground shadow */}
      <ellipse cx="365" cy="610" rx="250" ry="34" fill="#3D4534" fillOpacity="0.18" />

      {/* Phone group (tilted) */}
      <g transform="translate(332 170) rotate(-10 140 200)" filter="url(#phone-shadow)">
        {/* Phone body */}
        <rect x="0" y="0" width="280" height="430" rx="38" fill="#F7F4EA" />
        <rect x="10" y="10" width="260" height="410" rx="30" fill="url(#phone-screen)" />
        {/* Side button */}
        <rect x="276" y="110" width="5" height="44" rx="2.5" fill="#E6E1CC" />
        <rect x="-2" y="96" width="5" height="30" rx="2.5" fill="#E6E1CC" />

        {/* Top bar */}
        <g stroke="#7A847A" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M36 46 H58" />
          <path d="M36 54 H52" />
          <path d="M36 62 H58" />
        </g>
        <g transform="translate(220 42)">
          <circle cx="12" cy="12" r="8" fill="none" stroke="#7A847A" strokeWidth="2" />
          <circle cx="12" cy="12" r="2.5" fill="#7A847A" />
          <path d="M12 2 V-1 M12 25 V28 M2 12 H-1 M25 12 H28 M4.5 4.5 L2.5 2.5 M19.5 19.5 L21.5 21.5 M19.5 4.5 L21.5 2.5 M4.5 19.5 L2.5 21.5" stroke="#7A847A" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        {/* Screen title */}
        <text x="140" y="118" textAnchor="middle" fontSize="20" fontFamily="Inter, Arial, sans-serif" fontWeight="700" fill="#2F3A33">Fingerprint</text>
        <text x="140" y="140" textAnchor="middle" fontSize="9.5" fontFamily="Inter, Arial, sans-serif" fill="#7A857D">Secure access verification</text>

        {/* Fingerprint area */}
        <circle cx="140" cy="225" r="74" fill="#EEF2E3" stroke="#D7DEBF" strokeWidth="2" />
        <circle cx="140" cy="225" r="62" fill="url(#scan-lines)" stroke="#C9D3A8" strokeWidth="1.5" />
        <circle cx="140" cy="225" r="62" fill="none" stroke="#949D6A" strokeWidth="2" strokeDasharray="10 8" strokeOpacity="0.55" />
        {/* Fingerprint icon */}
        <g transform="translate(140 225)" stroke="#6F7E57" strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M-26 10 C -28 -8, -16 -28, 0 -30 C 16 -28, 28 -8, 26 10" />
          <path d="M-18 18 C -22 2, -14 -16, 0 -18 C 14 -16, 22 2, 18 18" />
          <path d="M-10 24 C -14 10, -8 -6, 0 -8 C 8 -6, 14 10, 10 24" />
          <path d="M-2 30 C -4 20, -2 8, 0 2 C 2 8, 4 20, 2 30" />
          <path d="M-30 -2 C -22 -4, -14 -2, -8 2" />
          <path d="M30 -2 C 22 -4, 14 -2, 8 2" />
          <path d="M-18 34 C -10 28, -4 28, 0 30 C 4 28, 10 28, 18 34" />
        </g>
        {/* Scan line */}
        <rect x="78" y="214" width="124" height="3" rx="1.5" fill="#949D6A" fillOpacity="0.55" />
        <rect x="78" y="214" width="124" height="14" rx="0" fill="url(#auth-bg-soft)" fillOpacity="0.25" />

        {/* Progress / status */}
        <text x="140" y="332" textAnchor="middle" fontSize="10" fontFamily="Inter, Arial, sans-serif" fill="#6E7A6D" letterSpacing="1.2">SCANNING</text>
        <rect x="70" y="344" width="140" height="7" rx="3.5" fill="#DCE3C8" />
        <rect x="70" y="344" width="92" height="7" rx="3.5" fill="#949D6A" />
        <circle cx="162" cy="347.5" r="5.5" fill="#F7F4EA" stroke="#949D6A" strokeWidth="2" />

        {/* Instruction */}
        <text x="140" y="386" textAnchor="middle" fontSize="9.5" fontFamily="Inter, Arial, sans-serif" fill="#7A857D">Place and tap your finger on the sensor</text>
      </g>

      {/* Speech bubble with check */}
      <g transform="translate(128 150)" filter="url(#float-shadow)">
        <path d="M0 28 C 0 12.536 12.536 0 28 0 H 126 C 141.464 0 154 12.536 154 28 V 62 C 154 77.464 141.464 90 126 90 H 72 L 50 116 L 52 90 H 28 C 12.536 90 0 77.464 0 62 Z" fill="#F7F4EA" />
        <circle cx="52" cy="45" r="18" fill="#E7EED4" />
        <path d="M43 45 L50 52 L63 37" fill="none" stroke="#7E8A5B" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="78" y="36" width="52" height="5" rx="2.5" fill="#D7DEBF" />
        <rect x="78" y="48" width="36" height="5" rx="2.5" fill="#E3E8D2" />
      </g>

      {/* Padlock */}
      <g transform="translate(548 292)" filter="url(#float-shadow)">
        <circle cx="58" cy="72" r="72" fill="#F7F4EA" fillOpacity="0.18" />
        <path d="M34 62 V46 C 34 24 48 10 68 10 C 88 10 102 24 102 46 V62" fill="none" stroke="#F7F4EA" strokeWidth="10" strokeLinecap="round" />
        <rect x="22" y="58" width="92" height="76" rx="18" fill="#F7F4EA" />
        <rect x="22" y="58" width="92" height="76" rx="18" fill="url(#auth-bg-soft)" fillOpacity="0.25" />
        <circle cx="68" cy="92" r="9" fill="#949D6A" />
        <rect x="64.5" y="98" width="7" height="16" rx="3.5" fill="#949D6A" />
      </g>

      {/* Small floating shield/check badge */}
      <g transform="translate(560 500)" filter="url(#float-shadow)">
        <circle cx="28" cy="28" r="28" fill="#F7F4EA" fillOpacity="0.22" />
        <circle cx="28" cy="28" r="20" fill="#F7F4EA" fillOpacity="0.9" />
        <path d="M20 28 L26 34 L37 22" fill="none" stroke="#7E8A5B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Person */}
      <g transform="translate(95 250)">
        {/* Back arm */}
        <path d="M168 176 C 196 164, 226 156, 252 150" fill="none" stroke="#E8AE58" strokeWidth="22" strokeLinecap="round" />
        <circle cx="258" cy="148" r="12" fill="#F2D2B0" />

        {/* Legs */}
        <path d="M126 286 L108 392" stroke="#F2EEE3" strokeWidth="30" strokeLinecap="round" />
        <path d="M164 286 L196 392" stroke="#ECE7D8" strokeWidth="30" strokeLinecap="round" />
        {/* Shoes */}
        <g fill="#3E4542">
          <path d="M72 386 H124 C 132 386, 138 392, 138 400 V408 H72 C 64 408, 60 402, 62 394 Z" />
          <path d="M168 386 H220 C 232 386, 238 394, 236 404 L235 408 H168 Z" />
          <rect x="98" y="398" width="40" height="5" rx="2.5" fill="#F7F4EA" fillOpacity="0.7" />
          <rect x="178" y="398" width="46" height="5" rx="2.5" fill="#F7F4EA" fillOpacity="0.7" />
        </g>

        {/* Torso / jacket */}
        <path d="M92 150 C 92 118, 116 98, 150 98 C 184 98, 210 120, 210 154 L 202 286 C 200 302, 186 314, 168 314 H 132 C 114 314, 100 302, 98 286 Z" fill="url(#jacket)" />
        <path d="M150 102 L150 314" stroke="#DFA24A" strokeWidth="2.5" strokeOpacity="0.55" />
        <path d="M150 108 L128 150 L150 170 L172 150 Z" fill="#F7F4EA" fillOpacity="0.9" />
        <path d="M128 150 L150 170 L172 150" fill="none" stroke="#E8DCC2" strokeWidth="2" />
        {/* Collar */}
        <path d="M132 106 L150 138 L168 106" fill="none" stroke="#E6B35A" strokeWidth="2.5" />
        {/* Pocket */}
        <path d="M172 214 H196 L192 238 H176 Z" fill="#EAAE52" fillOpacity="0.35" stroke="#DFA24A" strokeWidth="1.5" />
        {/* Jacket hem/shadow */}
        <path d="M104 272 C 126 292, 174 292, 198 272 L 196 292 C 176 308, 126 308, 106 292 Z" fill="#D99545" fillOpacity="0.25" />

        {/* Neck */}
        <rect x="140" y="78" width="20" height="28" rx="8" fill="#F2D2B0" />

        {/* Head */}
        <g transform="translate(126 18)">
          <path d="M10 42 C 8 20, 20 6, 40 6 C 60 6, 72 20, 70 42 C 68 62, 56 74, 40 74 C 24 74, 12 62, 10 42 Z" fill="#F2D2B0" />
          {/* Hair */}
          <path d="M8 44 C 4 24, 16 2, 42 0 C 66 -1, 80 16, 76 44 C 70 30, 60 24, 44 24 C 28 24, 16 30, 10 46 Z" fill="#3A2F2A" />
          <path d="M66 30 C 78 26, 84 34, 80 46" fill="none" stroke="#3A2F2A" strokeWidth="4" strokeLinecap="round" />
          {/* Face */}
          <path d="M33 46 C 36 43, 40 43, 43 46" fill="none" stroke="#3A2F2A" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="36" cy="48" r="1.8" fill="#3A2F2A" />
          <path d="M53 46 C 56 43, 60 43, 63 46" fill="none" stroke="#3A2F2A" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="56" cy="48" r="1.8" fill="#3A2F2A" />
          <path d="M47 46 L44 58 L50 58" fill="none" stroke="#D7A97E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M42 66 C 46 70, 52 70, 56 66" fill="none" stroke="#B07A5A" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="30" cy="58" r="3.5" fill="#E8A8A0" fillOpacity="0.45" />
          <circle cx="62" cy="58" r="3.5" fill="#E8A8A0" fillOpacity="0.45" />
          {/* Ear */}
          <ellipse cx="10" cy="48" rx="3.5" ry="5" fill="#EBC7A8" />
        </g>

        {/* Front arm reaching to phone */}
        <path d="M196 150 C 232 144, 278 150, 314 170" fill="none" stroke="url(#jacket-shadow)" strokeWidth="24" strokeLinecap="round" />
        <path d="M112 160 C 86 182, 78 214, 96 238" fill="none" stroke="#F0BE63" strokeWidth="22" strokeLinecap="round" />
        {/* Hand touching phone */}
        <g transform="translate(306 156) rotate(15)">
          <path d="M0 18 C 0 8, 8 0, 18 0 C 28 0, 36 8, 36 18 V34 C 36 46, 28 54, 18 54 C 8 54, 0 46, 0 34 Z" fill="#F2D2B0" />
          <rect x="6" y="-10" width="7" height="20" rx="3.5" fill="#F2D2B0" />
          <rect x="16" y="-14" width="7" height="24" rx="3.5" fill="#F2D2B0" />
          <rect x="26" y="-8" width="7" height="20" rx="3.5" fill="#F2D2B0" />
          <path d="M-2 16 C -8 10, -8 2, -2 -2" fill="none" stroke="#E3BE98" strokeWidth="6" strokeLinecap="round" />
        </g>

        {/* Sleeve cuff */}
        <path d="M292 160 C 300 154, 312 154, 322 160" fill="none" stroke="#D99545" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Small sparkle accents */}
      <g fill="#F7F4EA">
        <path d="M602 300 L608 314 L622 320 L608 326 L602 340 L596 326 L582 320 L596 314 Z" fillOpacity="0.7" />
        <path d="M132 118 L136 128 L146 132 L136 136 L132 146 L128 136 L118 132 L128 128 Z" fillOpacity="0.55" />
      </g>
    </svg>
  );
}
