const OUTLINE = "#171021";
const SKIN = { base: "#e8b78e", shade: "#c78f64", light: "#f6cfa8" };
const HAIR = { base: "#6f3326", shade: "#4a1f16", light: "#9a4a34" };
const EYE = "#1e2b38";
const ACCENT = "#f0cf6a";

const ARMOR = {
  cloth: { base: "#c9b78f", shade: "#a28a5c", light: "#e6d9b8" },
  leather: { base: "#8a5a34", shade: "#643c1f", light: "#ab7446" },
  reinforced: { base: "#6d482c", shade: "#4c301b", light: "#8a5f3c" },
  chain: { base: "#7c8794", shade: "#58626f", light: "#9ba6b3" },
  plate: { base: "#aab6c3", shade: "#7c8896", light: "#ccd6e0" },
  gilded: { base: "#d4a94a", shade: "#9c731f", light: "#f0d27e" },
};

const METAL = {
  ceramic: { base: "#bdb4a0", shade: "#8f8674", light: "#ded8c8" },
  bronze: { base: "#b07a3c", shade: "#7d511d", light: "#d39d5f" },
  iron: { base: "#7a828c", shade: "#525961", light: "#9aa2ac" },
  steel: { base: "#b9c4cf", shade: "#8792a0", light: "#dde6ee" },
  silver: { base: "#dfe7ee", shade: "#adb8c4", light: "#f4f8fb" },
  gold: { base: "#e9c45a", shade: "#b08a26", light: "#f7e29a" },
};

export const TIERS = [
  {
    name: "Recruit",
    blurb: "Bone sword · cloth tunic",
    armor: "cloth",
    weapon: "ceramic",
    shoulder: 0,
    shield: 0,
    cape: false,
    aura: false,
    crest: null,
    legs: "#8f7d5b",
    boots: "#7d6a4c",
    belt: "#6d5a40",
  },
  {
    name: "Trooper",
    blurb: "Bronze sword · leather",
    armor: "leather",
    weapon: "bronze",
    shoulder: 1,
    shield: 1,
    cape: false,
    aura: false,
    crest: "circle",
    legs: "#6d482c",
    boots: "#4a3424",
    belt: "#3f2a1b",
  },
  {
    name: "Specialist",
    blurb: "Iron sword · reinforced leather",
    armor: "reinforced",
    weapon: "iron",
    shoulder: 1,
    shield: 2,
    cape: false,
    aura: false,
    crest: "chevron",
    legs: "#5a3a22",
    boots: "#4a3424",
    belt: "#33231a",
  },
  {
    name: "Sergeant",
    blurb: "Steel sword · chainmail",
    armor: "chain",
    weapon: "steel",
    shoulder: 2,
    shield: 3,
    cape: false,
    aura: false,
    crest: "diamond",
    legs: "#6b7582",
    boots: "#3f4650",
    belt: "#2c323a",
  },
  {
    name: "Captain",
    blurb: "Silver sword · plate",
    armor: "plate",
    weapon: "silver",
    shoulder: 2,
    shield: 4,
    cape: false,
    aura: false,
    crest: "cross",
    legs: "#aab6c3",
    boots: "#7c8896",
    belt: "#5d6875",
  },
  {
    name: "Warlord",
    blurb: "Gold sword · gilded plate · cape",
    armor: "gilded",
    weapon: "gold",
    shoulder: 3,
    shield: 5,
    cape: true,
    aura: true,
    crest: "star",
    legs: "#c99f3f",
    boots: "#9c731f",
    belt: "#6e4f14",
  },
];

function defs(t, uid) {
  const a = ARMOR[t.armor];
  const m = METAL[t.weapon];
  return `
    <defs>
      <linearGradient id="${uid}-armor" x1="0.1" y1="0" x2="0.9" y2="1" color-interpolation="linearRGB">
        <stop offset="0" stop-color="${a.light}" />
        <stop offset="0.24" stop-color="${a.light}" />
        <stop offset="0.52" stop-color="${a.base}" />
        <stop offset="0.8" stop-color="${a.shade}" />
        <stop offset="1" stop-color="${a.shade}" />
      </linearGradient>
      <linearGradient id="${uid}-blade" x1="0" y1="0" x2="1" y2="0.35" color-interpolation="linearRGB">
        <stop offset="0" stop-color="${m.light}" />
        <stop offset="0.18" stop-color="${m.light}" />
        <stop offset="0.45" stop-color="${m.base}" />
        <stop offset="0.78" stop-color="${m.shade}" />
        <stop offset="1" stop-color="${m.shade}" />
      </linearGradient>
      <linearGradient id="${uid}-cape" x1="0" y1="0" x2="1" y2="1" color-interpolation="linearRGB">
        <stop offset="0" stop-color="#d4513f" />
        <stop offset="0.35" stop-color="#b0362f" />
        <stop offset="0.7" stop-color="#7a2020" />
        <stop offset="1" stop-color="#4a1010" />
      </linearGradient>
      <radialGradient id="${uid}-aura" cx="0.5" cy="0.45" r="0.55">
        <stop offset="0" stop-color="${ACCENT}" stop-opacity="0.3" />
        <stop offset="0.55" stop-color="${ACCENT}" stop-opacity="0.12" />
        <stop offset="1" stop-color="${ACCENT}" stop-opacity="0" />
      </radialGradient>
    </defs>
  `;
}

function groundShadow() {
  return `<ellipse cx="98" cy="222" rx="56" ry="8" fill="#141433" opacity="0.5" />`;
}

function aura(t, uid) {
  if (!t.aura) return "";
  const embers = Array.from({ length: 9 })
    .map((_, index) => {
      const x = 34 + ((index * 41) % 132);
      const y = 44 + ((index * 53) % 124);
      const r = 1.4 + (index % 3) * 0.9;
      const opacity = 0.2 + (index % 3) * 0.12;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${ACCENT}" opacity="${opacity}" />`;
    })
    .join("");
  return `
    <ellipse cx="100" cy="118" rx="94" ry="104" fill="url(#${uid}-aura)" />
    <circle cx="100" cy="118" r="74" fill="none" stroke="${ACCENT}" stroke-width="1" opacity="0.2" />
    <circle cx="100" cy="118" r="86" fill="none" stroke="${ACCENT}" stroke-width="1" opacity="0.1" stroke-dasharray="3 9" />
    ${embers}
    <ellipse cx="98" cy="221" rx="54" ry="6" fill="none" stroke="${ACCENT}" stroke-width="2" opacity="0.35" />
  `;
}

function cape(t, uid) {
  if (!t.cape) return "";
  return `
    <path d="M80 106 C58 128 44 158 46 198 L68 210 C62 176 76 148 98 128 Z" fill="url(#${uid}-cape)" stroke="${OUTLINE}" stroke-width="1.4" />
    <path d="M118 110 C132 132 138 162 134 192 L120 200 C124 170 116 142 104 124 Z" fill="#7a2020" stroke="${OUTLINE}" stroke-width="1.2" />
    <path d="M84 114 C72 138 66 168 70 196" fill="none" stroke="#561414" stroke-width="2" opacity="0.55" />
    <path d="M46 198 L68 210" fill="none" stroke="${ACCENT}" stroke-width="2" opacity="0.7" />
    <path d="M134 192 L120 200" fill="none" stroke="${ACCENT}" stroke-width="1.6" opacity="0.5" />
  `;
}

function backLeg(t) {
  const a = ARMOR[t.armor];
  return `
    <path d="M108 158 L122 186 L130 210 L142 216" fill="none" stroke="${OUTLINE}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M108 158 L122 186 L130 210 L142 216" fill="none" stroke="${t.legs}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M110 164 L122 188 L128 208" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.16" stroke-linecap="round" />
    <path d="M137 198 Q137 193 131 193 L123 193 Q117 193 117 199 L117 210 Q117 215 123 215 L145 215 Q152 215 152 210 Q152 205 145 203 Z" fill="${t.boots}" stroke="${OUTLINE}" stroke-width="1.3" stroke-linejoin="round" />
    <path d="M150 211 L119 211 Q117 211 117 214 Q117 218 121 218 L148 218 Q152 218 152 215 Q152 212 150 211 Z" fill="#241a2e" stroke="${OUTLINE}" stroke-width="1" stroke-linejoin="round" />
    <rect x="120" y="191" width="14" height="6" rx="2" fill="${a.base}" stroke="${OUTLINE}" stroke-width="1" />
    <path d="M145 203 Q137 200 127 202" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.16" stroke-linecap="round" />
    <ellipse cx="122" cy="186" rx="8" ry="6" fill="${a.shade}" opacity="0.7" />
  `;
}

function frontLeg(t) {
  const a = ARMOR[t.armor];
  return `
    <path d="M88 160 L76 188 L68 210 L58 218" fill="none" stroke="${OUTLINE}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M88 160 L76 188 L68 210 L58 218" fill="none" stroke="${t.legs}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M86 166 L76 188 L70 206" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.16" stroke-linecap="round" />
    <path d="M62 198 Q62 193 68 193 L76 193 Q82 193 82 199 L82 210 Q82 215 76 215 L54 215 Q47 215 47 210 Q47 205 54 203 Z" fill="${t.boots}" stroke="${OUTLINE}" stroke-width="1.3" stroke-linejoin="round" />
    <path d="M49 211 L80 211 Q82 211 82 214 Q82 218 78 218 L51 218 Q47 218 47 215 Q47 212 49 211 Z" fill="#241a2e" stroke="${OUTLINE}" stroke-width="1" stroke-linejoin="round" />
    <rect x="65" y="191" width="14" height="6" rx="2" fill="${a.base}" stroke="${OUTLINE}" stroke-width="1" />
    <path d="M54 203 Q62 200 72 202" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.16" stroke-linecap="round" />
    <ellipse cx="76" cy="188" rx="8" ry="6" fill="${a.shade}" opacity="0.7" />
  `;
}

function crest(shape) {
  if (!shape) return "";
  if (shape === "circle") {
    return `<circle cx="102" cy="132" r="7" fill="none" stroke="${ACCENT}" stroke-width="2" />`;
  }
  if (shape === "chevron") {
    return `<path d="M95 135 L102 126 L109 135 L105 135 L102 131 L99 135 Z" fill="${ACCENT}" />`;
  }
  if (shape === "diamond") {
    return `<path d="M102 124 L110 132 L102 140 L94 132 Z" fill="none" stroke="${ACCENT}" stroke-width="2" />`;
  }
  if (shape === "cross") {
    return `<path d="M100 124 h4 v6 h6 v4 h-6 v6 h-4 v-6 h-6 v-4 h6 z" fill="${ACCENT}" />`;
  }
  return `<path d="M102 122 l2.4 6.2 6.6 .3 -5.1 4.2 1.8 6.4 -5.7 -3.6 -5.7 3.6 1.8 -6.4 -5.1 -4.2 6.6 -.3 z" fill="${ACCENT}" />`;
}

function torso(t, uid) {
  const a = ARMOR[t.armor];
  let texture = "";
  if (t.armor === "chain") {
    texture = Array.from({ length: 10 })
      .map((_, index) => {
        const x = 84 + (index % 3) * 9;
        const y = 116 + Math.floor(index / 3) * 12;
        return `<circle cx="${x}" cy="${y}" r="2" fill="none" stroke="${a.shade}" stroke-width="1" opacity="0.6" />`;
      })
      .join("");
  }
  if (t.armor === "plate" || t.armor === "gilded") {
    texture = `
      <path d="M86 120 Q102 128 116 120" fill="none" stroke="${a.light}" stroke-width="2" opacity="0.6" />
      <path d="M88 142 Q102 148 114 142" fill="none" stroke="${a.shade}" stroke-width="2" opacity="0.45" />
    `;
  }
  if (t.armor === "gilded") {
    texture += `<path d="M82 150 Q102 158 120 150" fill="none" stroke="${ACCENT}" stroke-width="2" opacity="0.7" />`;
  }
  return `
    <path d="M76 106 Q94 96 112 100 Q126 104 128 114 L120 152 Q112 164 98 164 Q84 162 80 152 Z" fill="url(#${uid}-armor)" stroke="${OUTLINE}" stroke-width="1.6" />
    <path d="M118 108 Q128 116 124 150 Q118 162 106 164 Q116 150 118 130 Z" fill="${a.shade}" opacity="0.5" />
    <path d="M84 114 Q100 106 118 112" fill="none" stroke="${a.light}" stroke-width="2.4" opacity="0.7" />
    ${texture}
    <path d="M100 110 L96 158" fill="none" stroke="${OUTLINE}" stroke-width="1" opacity="0.25" />
    <path d="M80 152 L122 148 L124 160 L82 164 Z" fill="${t.belt}" stroke="${OUTLINE}" stroke-width="1.3" />
    <path d="M98 150 L106 150 L106 160 L98 161 Z" fill="${METAL.iron.light}" stroke="${OUTLINE}" stroke-width="1" />
    <path d="M82 160 L96 162 L94 176 L80 172 Z" fill="${a.shade}" stroke="${OUTLINE}" stroke-width="1.1" />
    <path d="M118 158 L104 160 L106 174 L120 170 Z" fill="${a.shade}" stroke="${OUTLINE}" stroke-width="1.1" />
    ${crest(t.crest)}
  `;
}

function swordArm(t) {
  const a = ARMOR[t.armor];
  return `
    <path d="M124 108 L138 126 L146 120" fill="none" stroke="${OUTLINE}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M124 108 L138 126 L146 120" fill="none" stroke="${a.base}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M126 112 L137 125" fill="none" stroke="${a.light}" stroke-width="2.4" opacity="0.45" stroke-linecap="round" />
    <circle cx="138" cy="126" r="5.5" fill="${a.base}" stroke="${OUTLINE}" stroke-width="1.1" />
    <circle cx="146" cy="120" r="7.5" fill="${a.shade}" stroke="${OUTLINE}" stroke-width="1.2" />
  `;
}

function shieldArm(t) {
  const a = ARMOR[t.armor];
  return `
    <path d="M78 110 L68 132 L62 148" fill="none" stroke="${OUTLINE}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M78 110 L68 132 L62 148" fill="none" stroke="${a.base}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M76 114 L69 132" fill="none" stroke="${a.light}" stroke-width="2.4" opacity="0.45" stroke-linecap="round" />
    <circle cx="62" cy="148" r="7" fill="${a.shade}" stroke="${OUTLINE}" stroke-width="1.2" />
  `;
}

function shield(t) {
  if (!t.shield) return "";
  const rim =
    t.shield === 1
      ? METAL.ceramic
      : t.shield === 2
        ? METAL.iron
        : t.shield === 3
          ? METAL.steel
          : t.shield === 4
            ? METAL.silver
            : METAL.gold;
  const cross =
    t.shield >= 4
      ? `
        <rect x="-3" y="-24" width="6" height="48" fill="${rim.light}" stroke="${OUTLINE}" stroke-width="0.8" />
        <rect x="-15" y="-4" width="30" height="6" fill="${rim.light}" stroke="${OUTLINE}" stroke-width="0.8" />
      `
      : "";
  return `
    <g transform="translate(60 150) rotate(-14)">
      <path d="M-18 -30 L18 -26 L16 8 Q14 26 0 36 Q-14 26 -16 8 Z" fill="#8a5a34" stroke="${OUTLINE}" stroke-width="1.4" stroke-linejoin="round" />
      <path d="M-10 -24 V30 M0 -26 V34 M10 -24 V28" fill="none" stroke="#6d4525" stroke-width="1" opacity="0.55" />
      ${cross}
      <circle cx="0" cy="0" r="6" fill="${rim.light}" stroke="${OUTLINE}" stroke-width="1" />
      <path d="M-18 -30 L18 -26 L16 8 Q14 26 0 36 Q-14 26 -16 8 Z" fill="none" stroke="${rim.base}" stroke-width="${t.shield === 1 ? 2 : 3.5}" stroke-linejoin="round" />
    </g>
  `;
}

function shoulders(t) {
  const a = ARMOR[t.armor];
  if (t.shoulder === 0) return "";
  if (t.shoulder === 1) {
    return `
      <ellipse cx="76" cy="108" rx="12" ry="7" transform="rotate(-18 76 108)" fill="${a.base}" stroke="${OUTLINE}" stroke-width="1.2" />
      <ellipse cx="124" cy="106" rx="12" ry="7" transform="rotate(18 124 106)" fill="${a.base}" stroke="${OUTLINE}" stroke-width="1.2" />
      <path d="M66 106 Q74 101 84 105" fill="none" stroke="${a.light}" stroke-width="1.6" opacity="0.6" />
      <path d="M134 104 Q126 99 116 103" fill="none" stroke="${a.light}" stroke-width="1.6" opacity="0.6" />
    `;
  }
  const big = `
    <path d="M76 100 Q60 102 58 116 Q58 126 70 126 Q84 124 84 112 Q84 104 76 100 Z" fill="${a.base}" stroke="${OUTLINE}" stroke-width="1.3" />
    <path d="M124 100 Q140 102 142 114 Q142 124 132 124 Q118 122 118 110 Q118 102 124 100 Z" fill="${a.base}" stroke="${OUTLINE}" stroke-width="1.3" />
    <path d="M64 108 Q72 102 82 106" fill="none" stroke="${a.light}" stroke-width="2" opacity="0.6" />
    <path d="M136 106 Q128 102 118 106" fill="none" stroke="${a.light}" stroke-width="2" opacity="0.6" />
  `;
  const mantle =
    t.shoulder === 3
      ? `
        <path d="M72 102 Q98 90 126 100 Q120 114 112 110 Q100 103 88 108 Q78 112 72 102 Z" fill="#9b2c2c" stroke="${OUTLINE}" stroke-width="1.2" />
        <path d="M76 102 Q98 93 122 101" fill="none" stroke="${ACCENT}" stroke-width="2" />
      `
      : "";
  return big + mantle;
}

function head(t) {
  return `
    <rect x="92" y="82" width="12" height="16" rx="4" fill="${SKIN.shade}" stroke="${OUTLINE}" stroke-width="1" />
    <g transform="translate(96 74) rotate(-6)">
      <circle cx="0" cy="0" r="22" fill="${SKIN.base}" stroke="${OUTLINE}" stroke-width="1.5" />
      <circle cx="19" cy="3" r="4.5" fill="${SKIN.base}" stroke="${OUTLINE}" stroke-width="1" />
      <path d="M-22 0 Q-24 -26 0 -28 Q24 -27 24 0 Q21 -5 17 -9 Q13 -3 9 -7 Q4 -1 -1 -5 Q-6 0 -11 -6 Q-15 -1 -19 -4 Q-21 1 -22 0 Z" fill="${HAIR.base}" stroke="${OUTLINE}" stroke-width="1.4" stroke-linejoin="round" />
      <path d="M18 -10 Q27 -2 22 12 Q18 4 14 -4 Z" fill="${HAIR.shade}" stroke="${OUTLINE}" stroke-width="1.1" stroke-linejoin="round" />
      <path d="M-18 -3 Q-21 6 -16 12 Q-14 4 -14 -4 Z" fill="${HAIR.base}" stroke="${OUTLINE}" stroke-width="1.1" stroke-linejoin="round" />
      <path d="M-10 -24 Q2 -30 14 -24 Q4 -26 -6 -22 Z" fill="${HAIR.light}" opacity="0.8" />
      <path d="M-14 -1 L-6 1 M3 0 L11 2" fill="none" stroke="${HAIR.shade}" stroke-width="1.8" stroke-linecap="round" />
      <circle cx="-8" cy="4" r="2.6" fill="${EYE}" />
      <circle cx="8" cy="3" r="2.6" fill="${EYE}" />
      <circle cx="-7.2" cy="3.2" r="0.9" fill="#ffffff" opacity="0.9" />
      <circle cx="8.8" cy="2.2" r="0.9" fill="#ffffff" opacity="0.9" />
      <path d="M-1 9 L2 10" fill="none" stroke="${SKIN.shade}" stroke-width="1.4" stroke-linecap="round" />
      <path d="M-7 14 Q-1 17 6 13" fill="none" stroke="#8a4a44" stroke-width="1.6" stroke-linecap="round" />
    </g>
  `;
}

function sword(t, uid) {
  const m = METAL[t.weapon];
  const a = ARMOR[t.armor];
  const glove = t.armor === "plate" || t.armor === "gilded" ? a.shade : "#4a3424";
  return `
    <g transform="translate(146 120) rotate(34)">
      <polygon points="-3.5,-8 -2.5,-68 0,-80 2.5,-68 3.5,-8" fill="url(#${uid}-blade)" stroke="${OUTLINE}" stroke-width="1.1" stroke-linejoin="round" />
      <line x1="0" y1="-14" x2="0" y2="-66" stroke="${m.light}" stroke-width="1.3" opacity="0.85" />
      <path d="M-18 -10 Q0 -17 18 -10 Q0 -3 -18 -10 Z" fill="${m.shade}" stroke="${OUTLINE}" stroke-width="1.1" />
      <rect x="-3" y="-4" width="6" height="15" rx="2" fill="#4a3424" stroke="${OUTLINE}" stroke-width="1.1" />
      <circle cx="0" cy="14" r="4" fill="${m.light}" stroke="${OUTLINE}" stroke-width="1.1" />
      <circle cx="0" cy="14" r="1.6" fill="${ACCENT}" />
    </g>
    <circle cx="146" cy="120" r="7.5" fill="${glove}" stroke="${OUTLINE}" stroke-width="1.2" />
    <path d="M141 117 Q146 114 151 117 M141 121 Q146 118 151 121" fill="none" stroke="#2a1c12" stroke-width="1.1" opacity="0.65" stroke-linecap="round" />
    <path d="M141 116 Q146 113 151 116" fill="none" stroke="${a.light}" stroke-width="1" opacity="0.45" stroke-linecap="round" />
  `;
}

export function avatarInner(t, uid = "av") {
  return `
    ${defs(t, uid)}
    ${groundShadow()}
    ${aura(t, uid)}
    ${cape(t, uid)}
    ${backLeg(t)}
    ${frontLeg(t)}
    ${torso(t, uid)}
    ${swordArm(t)}
    ${shieldArm(t)}
    ${shield(t)}
    ${shoulders(t)}
    ${head(t)}
    ${sword(t, uid)}
  `;
}

export function avatarSvg(t, uid = "av", attrs = "") {
  return `<svg viewBox="0 0 200 240" role="img" aria-label="${t.name} tier avatar" ${attrs}>${avatarInner(t, uid)}</svg>`;
}
