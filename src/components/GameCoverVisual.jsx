import {useState} from 'react';

function renderArtByTheme({id, title, category, accentColor}) {
  const key = `${id} ${title}`.toLowerCase();

  // Football / CFB / Retro Bowl
  if (key.includes('football') || key.includes('cfb') || key.includes('bowl') || key.includes('gridiron')) {
    return (
      <g>
        <rect x="28" y="36" width="264" height="168" rx="12" fill="#0F5132" stroke="#1E3A2F" strokeWidth="2" />
        <line x1="80" y1="36" x2="80" y2="204" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" />
        <line x1="133" y1="36" x2="133" y2="204" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" />
        <line x1="187" y1="36" x2="187" y2="204" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" />
        <line x1="240" y1="36" x2="240" y2="204" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" />
        <ellipse cx="160" cy="120" rx="44" ry="26" fill="#9A3412" stroke="#FED7AA" strokeWidth="2.5" />
        <line x1="138" y1="120" x2="182" y2="120" stroke="#FFF7ED" strokeWidth="2.5" />
        <line x1="148" y1="113" x2="148" y2="127" stroke="#FFF7ED" strokeWidth="2" />
        <line x1="160" y1="113" x2="160" y2="127" stroke="#FFF7ED" strokeWidth="2" />
        <line x1="172" y1="113" x2="172" y2="127" stroke="#FFF7ED" strokeWidth="2" />
      </g>
    );
  }

  // Basketball
  if (key.includes('basket')) {
    return (
      <g>
        <rect x="44" y="44" width="232" height="152" rx="10" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        <circle cx="160" cy="120" r="40" fill="#EA580C" stroke="#FDBA74" strokeWidth="2.5" />
        <path d="M120 120 H200 M160 80 V160" stroke="#7C2D12" strokeWidth="2" />
        <path d="M132 92 Q160 120 132 148 M188 92 Q160 120 188 148" stroke="#7C2D12" strokeWidth="2" fill="none" />
      </g>
    );
  }

  // Baseball
  if (key.includes('baseball')) {
    return (
      <g>
        <polygon points="160,44 236,120 160,196 84,120" fill="#0F5132" stroke="#D97706" strokeWidth="4" />
        <circle cx="160" cy="120" r="24" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
        <path d="M145 104 Q156 120 145 136 M175 104 Q164 120 175 136" stroke="#EF4444" strokeWidth="2" fill="none" />
      </g>
    );
  }

  // Soccer
  if (key.includes('soccer')) {
    return (
      <g>
        <rect x="34" y="42" width="252" height="156" rx="10" fill="#0F5132" stroke="#34D399" strokeOpacity="0.4" strokeWidth="2" />
        <line x1="160" y1="42" x2="160" y2="198" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" />
        <circle cx="160" cy="120" r="34" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" fill="none" />
        <circle cx="160" cy="120" r="22" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2" />
        <polygon points="160,108 171,116 167,129 153,129 149,116" fill="#0F172A" />
      </g>
    );
  }

  // Pong / Table Sports
  if (key.includes('pong')) {
    return (
      <g>
        <rect x="36" y="44" width="248" height="152" rx="10" fill="#090E19" stroke="#243047" strokeWidth="2" />
        <line x1="160" y1="52" x2="160" y2="188" stroke="#334155" strokeWidth="2" strokeDasharray="6 6" />
        <rect x="54" y="80" width="10" height="56" rx="3" fill="#F1F5F9" />
        <rect x="256" y="104" width="10" height="56" rx="3" fill={accentColor} />
        <circle cx="176" cy="112" r="8" fill="#F59E0B" />
      </g>
    );
  }

  // Kart / Racing / Highway / Drift
  if (category === 'Racing' || key.includes('kart') || key.includes('road') || key.includes('highway') || key.includes('drift') || key.includes('speedway') || key.includes('gp') || key.includes('sprint') || key.includes('cruise') || key.includes('autobahn') || key.includes('overdrive') || key.includes('express') || key.includes('rush')) {
    return (
      <g>
        <path d="M56 204 L112 36 H208 L264 204 Z" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        <line x1="160" y1="44" x2="160" y2="196" stroke="#F59E0B" strokeWidth="3" strokeDasharray="12 10" />
        <rect x="132" y="118" width="56" height="40" rx="8" fill={accentColor} stroke="#F8FAFC" strokeWidth="2" />
        <rect x="142" y="104" width="36" height="20" rx="5" fill="#0F172A" />
      </g>
    );
  }

  // Tank / Diep / Arras
  if (key.includes('diep') || key.includes('arras')) {
    return (
      <g>
        <polygon points="74,82 96,68 112,92 86,104" fill="#F59E0B" />
        <polygon points="224,148 250,148 250,174 224,174" fill="#A855F7" />
        <rect x="160" y="108" width="54" height="24" rx="4" fill="#64748B" stroke="#94A3B8" strokeWidth="2" />
        <circle cx="152" cy="120" r="30" fill={accentColor} stroke="#E2E8F0" strokeWidth="3" />
      </g>
    );
  }

  // FPS / Crosshair / Shooters
  if (key.includes('krunker') || key.includes('shell') || key.includes('venge') || key.includes('deadshot') || key.includes('kirka') || key.includes('kour') || key.includes('repuls') || key.includes('ev-io') || key.includes('gats') || key.includes('narrow') || key.includes('voxiom')) {
    return (
      <g>
        <circle cx="160" cy="120" r="46" stroke={accentColor} strokeWidth="2.5" fill="#141C2F" />
        <circle cx="160" cy="120" r="22" stroke="#F1F5F9" strokeOpacity="0.6" strokeWidth="1.5" fill="none" />
        <line x1="160" y1="58" x2="160" y2="96" stroke={accentColor} strokeWidth="3" />
        <line x1="160" y1="144" x2="160" y2="182" stroke={accentColor} strokeWidth="3" />
        <line x1="98" y1="120" x2="136" y2="120" stroke={accentColor} strokeWidth="3" />
        <line x1="184" y1="120" x2="222" y2="120" stroke={accentColor} strokeWidth="3" />
        <circle cx="160" cy="120" r="4" fill="#EF4444" />
      </g>
    );
  }

  // Snake / Slither / Powerline / Curve
  if (key.includes('snake') || key.includes('slither') || key.includes('viper') || key.includes('cobra') || key.includes('python') || key.includes('mamba') || key.includes('anaconda') || key.includes('serpent') || key.includes('adder') || key.includes('worm') || key.includes('taipan') || key.includes('boa') || key.includes('powerline') || key.includes('curve')) {
    return (
      <g>
        <path d="M68 152 Q108 68 160 120 T248 92" stroke={accentColor} strokeWidth="18" strokeLinecap="round" fill="none" />
        <circle cx="248" cy="92" r="11" fill="#F8FAFC" />
        <circle cx="252" cy="89" r="3" fill="#0B111E" />
        <circle cx="96" cy="84" r="9" fill="#F59E0B" />
        <circle cx="212" cy="156" r="7" fill="#38BDF8" />
      </g>
    );
  }

  // Tetris / Jstris / TETR.IO / Stacker
  if (key.includes('tetr') || key.includes('jstris') || key.includes('stack') || key.includes('block') || key.includes('drop') || key.includes('fit')) {
    return (
      <g>
        <rect x="112" y="64" width="24" height="24" rx="3" fill="#38BDF8" stroke="#0B111E" strokeWidth="2" />
        <rect x="136" y="64" width="24" height="24" rx="3" fill="#38BDF8" stroke="#0B111E" strokeWidth="2" />
        <rect x="136" y="88" width="24" height="24" rx="3" fill="#38BDF8" stroke="#0B111E" strokeWidth="2" />
        <rect x="160" y="88" width="24" height="24" rx="3" fill="#38BDF8" stroke="#0B111E" strokeWidth="2" />
        <rect x="88" y="152" width="24" height="24" rx="3" fill="#F59E0B" stroke="#0B111E" strokeWidth="2" />
        <rect x="112" y="152" width="24" height="24" rx="3" fill="#F59E0B" stroke="#0B111E" strokeWidth="2" />
        <rect x="136" y="152" width="24" height="24" rx="3" fill="#F59E0B" stroke="#0B111E" strokeWidth="2" />
        <rect x="160" y="152" width="24" height="24" rx="3" fill="#10B981" stroke="#0B111E" strokeWidth="2" />
        <rect x="184" y="152" width="24" height="24" rx="3" fill="#10B981" stroke="#0B111E" strokeWidth="2" />
        <rect x="184" y="128" width="24" height="24" rx="3" fill="#10B981" stroke="#0B111E" strokeWidth="2" />
        <rect x="208" y="152" width="24" height="24" rx="3" fill="#EF4444" stroke="#0B111E" strokeWidth="2" />
      </g>
    );
  }

  // Cookie Clicker
  if (key.includes('cookie')) {
    return (
      <g>
        <circle cx="160" cy="120" r="54" fill="#B45309" stroke="#F59E0B" strokeWidth="3" />
        <circle cx="142" cy="100" r="7" fill="#451A03" />
        <circle cx="176" cy="96" r="6" fill="#451A03" />
        <circle cx="152" cy="128" r="8" fill="#451A03" />
        <circle cx="184" cy="132" r="7" fill="#451A03" />
        <circle cx="136" cy="144" r="5" fill="#451A03" />
      </g>
    );
  }

  // Chrome Dino
  if (key.includes('dino')) {
    return (
      <g>
        <line x1="40" y1="168" x2="280" y2="168" stroke="#475569" strokeWidth="3" />
        <path d="M96 168 V136 H112 V112 H148 V126 H134 V142 H126 V168 H114 V152 H106 V168 Z" fill="#CBD5E1" />
        <rect x="132" y="116" width="5" height="5" fill="#0B111E" />
        <path d="M210 168 V134 H218 V146 H224 V138 H230 V152 H218 V168 Z" fill="#10B981" />
      </g>
    );
  }

  // Alchemy / Craft / Sandspiel
  if (key.includes('alchemy') || key.includes('craft') || key.includes('sand')) {
    return (
      <g>
        <path d="M138 64 H182 L176 92 L208 164 A12 12 0 0 1 197 180 H123 A12 12 0 0 1 112 164 L144 92 Z" fill="#1E293B" stroke={accentColor} strokeWidth="3" />
        <path d="M126 144 H194 L204 166 A8 8 0 0 1 196 176 H124 A8 8 0 0 1 116 166 Z" fill={accentColor} fillOpacity="0.8" />
        <circle cx="154" cy="124" r="5" fill="#F8FAFC" />
        <circle cx="170" cy="108" r="4" fill="#38BDF8" />
      </g>
    );
  }

  // Minesweeper
  if (key.includes('mine') || key.includes('sweep')) {
    return (
      <g>
        <rect x="96" y="56" width="40" height="40" rx="5" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        <rect x="140" y="56" width="40" height="40" rx="5" fill="#0F172A" stroke="#334155" strokeWidth="2" />
        <rect x="184" y="56" width="40" height="40" rx="5" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        <rect x="96" y="100" width="40" height="40" rx="5" fill="#0F172A" stroke="#334155" strokeWidth="2" />
        <rect x="140" y="100" width="40" height="40" rx="5" fill="#991B1B" stroke="#EF4444" strokeWidth="2" />
        <rect x="184" y="100" width="40" height="40" rx="5" fill="#0F172A" stroke="#334155" strokeWidth="2" />
        <rect x="96" y="144" width="40" height="40" rx="5" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        <rect x="140" y="144" width="40" height="40" rx="5" fill="#0F172A" stroke="#334155" strokeWidth="2" />
        <rect x="184" y="144" width="40" height="40" rx="5" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        <circle cx="160" cy="120" r="11" fill="#F8FAFC" />
        <polygon points="110,64 110,88 128,74" fill="#F59E0B" />
      </g>
    );
  }

  // Space Shooter / Wings
  if (key.includes('star') || key.includes('nova') || key.includes('wing') || key.includes('galactic') || key.includes('void') || key.includes('orbital') || key.includes('pulse') || key.includes('omega-fleet') || key.includes('solar') || key.includes('comet-warden')) {
    return (
      <g>
        <polygon points="160,64 196,154 160,138 124,154" fill={accentColor} stroke="#F8FAFC" strokeWidth="2" />
        <rect x="157" y="40" width="6" height="16" rx="2" fill="#38BDF8" />
        <circle cx="88" cy="76" r="4" fill="#94A3B8" />
        <circle cx="236" cy="96" r="3" fill="#94A3B8" />
        <circle cx="96" cy="168" r="3" fill="#94A3B8" />
      </g>
    );
  }

  // Simon / Echo Pads
  if (key.includes('echo') || key.includes('simon') || key.includes('tone') || key.includes('synth') || key.includes('chord') || key.includes('prisma') || key.includes('recall') || key.includes('sonic-6')) {
    return (
      <g>
        <rect x="108" y="68" width="48" height="48" rx="8" fill="#10B981" />
        <rect x="164" y="68" width="48" height="48" rx="8" fill="#EF4444" />
        <rect x="108" y="124" width="48" height="48" rx="8" fill="#F59E0B" />
        <rect x="164" y="124" width="48" height="48" rx="8" fill="#38BDF8" />
      </g>
    );
  }

  // 2048 / Sliding Tiles / Memory / Tic-Tac-Toe
  if (category === 'Puzzle' || category === 'Strategy') {
    return (
      <g>
        <rect x="92" y="54" width="62" height="62" rx="10" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        <rect x="166" y="54" width="62" height="62" rx="10" fill={accentColor} />
        <rect x="92" y="126" width="62" height="62" rx="10" fill={accentColor} fillOpacity="0.35" stroke={accentColor} strokeWidth="2" />
        <rect x="166" y="126" width="62" height="62" rx="10" fill="#1E293B" stroke="#334155" strokeWidth="2" />
      </g>
    );
  }

  // Multiplayer / Arcade default emblem
  return (
    <g>
      <circle cx="132" cy="120" r="32" fill={accentColor} fillOpacity="0.85" />
      <circle cx="188" cy="120" r="32" fill="#38BDF8" fillOpacity="0.8" />
      <circle cx="160" cy="96" r="14" fill="#F8FAFC" fillOpacity="0.9" />
    </g>
  );
}

export function GameCoverVisual({id, title, category = 'Arcade', coverImage, accentColor = '#F59E0B'}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (coverImage && !imgFailed) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B111E]">
        <img
          src={coverImage}
          alt={`${title} cover artwork`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#0E1626]"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 320 240"
        className="h-full w-full transition-transform duration-200 group-hover:scale-[1.03]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={`grid-${id}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" stroke="#1E293B" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="320" height="240" fill={`url(#grid-${id})`} />
        {renderArtByTheme({id, title, category, accentColor})}
      </svg>
    </div>
  );
}
