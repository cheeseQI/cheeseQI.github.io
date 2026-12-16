import React from 'react';

export function Campfire() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 34 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
    >
      <path d="M9 24Q3 17 12 11L12 16Q20 9 16 2Q28 10 23 16L28 12Q30 22 23 24M4 26L30 34M4 34L30 26" />
    </svg>
  );
}

export function Reticle() {
  return (
    <svg aria-hidden="true" id="reticle" viewBox="-100 -100 200 200" fill="currentColor">
      <defs>
        <g id="arc">
          <path d="M-83 -32A89 89 0 0 1 -32 -83" fill="none" stroke="currentColor" strokeWidth="1.65" />
          <path d="M-72 -72h10l6 6h-10v10l-6-6Z" />
        </g>
      </defs>
      <use href="#arc" />
      <use href="#arc" transform="rotate(90)" />
      <use href="#arc" transform="rotate(180)" />
      <use href="#arc" transform="rotate(270)" />
      <circle r="1.6" stroke="#0d1c22" strokeWidth=".7" fill="#a6fff6" />
    </svg>
  );
}

export function Deck({ children }) {
  return (
    <svg id="deck" viewBox="0 0 1000 204" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="case" x2=".28" y2="1">
          <stop stopColor="#513829" />
          <stop offset=".14" stopColor="#231613" />
          <stop offset=".27" stopColor="#38251c" />
          <stop offset=".85" stopColor="#110b0a" />
          <stop offset="1" stopColor="#493222" />
        </linearGradient>
        <radialGradient id="tube">
          <stop stopColor="#172846" />
          <stop offset=".76" stopColor="#0a1429" />
          <stop offset="1" stopColor="#050812" />
        </radialGradient>
        <radialGradient id="rim">
          <stop stopColor="#433424" />
          <stop offset=".62" stopColor="#71523b" />
          <stop offset=".65" stopColor="#160e0a" />
          <stop offset=".9" stopColor="#070507" />
          <stop offset="1" stopColor="#37231a" />
        </radialGradient>
        <pattern width="4" height="4" patternUnits="userSpaceOnUse" id="scan">
          <rect width="4" height="1" fill="#0003" />
        </pattern>
      </defs>
      <path
        d="M-50 190L340 140Q551 -118 713 140L1060 218"
        stroke="#08080a"
        strokeWidth="15"
        fill="none"
      />
      <path
        d="M0 111L230 133L318 115L738 118L798 77L1000 184V210H0Z"
        fill="#18100e"
        stroke="#070506"
        strokeWidth="9"
      />
      <g transform="rotate(-10 80 165)">
        <rect
          x="-40"
          y="21"
          rx="15"
          width="269"
          height="205"
          fill="url(#case)"
          stroke="#100b08"
          strokeWidth="4"
        />
        <rect
          x="-20"
          y="36"
          rx="10"
          width="224"
          height="173"
          fill="#11222b"
          stroke="#060608"
          strokeWidth="9"
        />
        <g fill="none" stroke="#76989f" opacity=".84">
          <ellipse cx="76" cy="111" rx="95" ry="29" transform="rotate(-20 76 111)" />
          <ellipse cx="76" cy="111" rx="93" ry="28" transform="rotate(37 76 111)" />
          <circle cx="76" cy="111" r="42" />
          <path d="M30 190L156 40M-25 130L190 88" />
          <circle cx="44" cy="160" r="6" fill="#97dacb" />
          <circle cx="152" cy="135" r="9" fill="#98bddf" />
        </g>
        <rect x="-20" y="36" width="224" height="173" fill="url(#scan)" />
      </g>
      <path d="M308 203V93L278 74V56L303 53L324 67V203" fill="#2d201a" stroke="#09090a" strokeWidth="9" />
      <path
        d="M386 62L729 62Q744 62 745 77L765 193Q766 200 749 200H362L375 76Q376 62 386 62Z"
        fill="url(#case)"
        stroke="#0b0807"
        strokeWidth="6"
      />
      <rect
        x="401"
        y="81"
        width="319"
        height="104"
        rx="12"
        fill="url(#tube)"
        stroke="#090605"
        strokeWidth="9"
      />
      <g fill="#a2efd0" style={{ filter: 'drop-shadow(0 0 6px #538fbd)' }}>
        <text
          id="display"
          textAnchor="middle"
          x="560"
          y="129"
          fontFamily="Consolas,monospace"
          fontSize="23"
        >
          {children}
        </text>
        <path
          d="M449 155Q480 147 495 155T530 157Q542 161 549 151Q555 144 565 154T608 155T643 154T675 155"
          fill="none"
          stroke="#7cc4b4"
          strokeWidth="2"
        />
      </g>
      <rect x="404" y="85" width="314" height="94" rx="10" fill="url(#scan)" />
      <g transform="rotate(10 825 128)">
        <path d="M757 93H938V204H777Z" fill="url(#case)" stroke="#0b0807" strokeWidth="7" />
        <circle
          cx="784"
          cy="85"
          r="14"
          fill="#fff8ee"
          style={{ filter: 'drop-shadow(0 0 13px #fff9)' }}
        />
        <circle
          cx="844"
          cy="85"
          r="14"
          fill="#75fdea"
          style={{ filter: 'drop-shadow(0 0 12px #68ffedb0)' }}
        />
        <circle
          cx="902"
          cy="85"
          r="14"
          fill="#e59858"
          style={{ filter: 'drop-shadow(0 0 11px #ffc37796)' }}
        />
        <path d="M765 97H924" stroke="#120b0b" strokeWidth="10" />
        <circle cx="845" cy="155" r="43" fill="url(#rim)" />
        <circle
          cx="845"
          cy="155"
          r="22"
          fill="none"
          stroke="#0a0706"
          strokeDasharray="2 4"
          strokeWidth="4"
        />
        <path d="M845 155L833 137" stroke="#080706" strokeWidth="3" />
      </g>
    </svg>
  );
}

const worldIcons = [
  <>
    <circle cx="31" cy="25" r="19" />
    <ellipse cx="31" cy="25" rx="30" ry="6" transform="rotate(-19 31 25)" />
    <path d="M14 17Q34 8 39 16M25 37Q37 40 45 29" />
  </>,
  <path d="M31 3L18 20H24L14 32H21L11 41H28V48H34V41H51L41 32H48L38 20H44Z" />,
  <>
    <circle cx="31" cy="25" r="21" />
    <path d="M24 6L27 17L19 23L10 22M51 21L40 26L38 37L29 46M26 17L32 25" />
  </>,
  <>
    <circle cx="16" cy="33" r="13" />
    <circle cx="46" cy="16" r="13" />
    <path d="M12 20Q21 8 34 9M26 42Q41 41 48 29" />
  </>,
];

export function LogIcon({ index }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 62 50"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      id="icon"
    >
      {index === -1 ? (
        <>
          <circle cx="30" cy="14" r="10" />
          <path d="M9 46Q30 6 51 46" />
        </>
      ) : (
        worldIcons[index]
      )}
    </svg>
  );
}
