import React from "react";

type HairStyle = "spiky" | "short" | "bun" | "ponytail" | "long" | "cap";

type AvatarPreset = {
  id: string;
  skin: string;
  hair: string;
  style: HairStyle;
  cap: string;   // cor do boné
  eye: string;
  cloth: string; // cor da jaqueta
};

const SKIN = { light: "#f2c9a0", med: "#d69f7e", tan: "#c2895f", deep: "#8d5a3c", pale: "#f7d9bf" };
const HAIR = { blonde: "#f4d35e", black: "#2b2b33", brown: "#6b4423", red: "#c1443c", pink: "#ec9ec5", white: "#e9ebf0", teal: "#3fae9a", blue: "#3f6fb5" };
const CAP = { red: "#e23b3b", blue: "#2f6fb0", black: "#3a3a44", green: "#3f8f5a", yellow: "#e6b422" };

export const AVATARS: AvatarPreset[] = [
  { id: "a1", skin: SKIN.light, hair: HAIR.black, style: "cap", cap: CAP.red, eye: "#4a3220", cloth: "#2f6fb0" },
  { id: "a2", skin: SKIN.med, hair: HAIR.brown, style: "cap", cap: CAP.blue, eye: "#6b4423", cloth: "#e23b3b" },
  { id: "a3", skin: SKIN.pale, hair: HAIR.pink, style: "long", cap: CAP.red, eye: "#2fae74", cloth: "#c73f5a" },
  { id: "a4", skin: SKIN.tan, hair: HAIR.brown, style: "short", cap: CAP.black, eye: "#4a3220", cloth: "#3d6b52" },
  { id: "a5", skin: SKIN.light, hair: HAIR.blonde, style: "spiky", cap: CAP.green, eye: "#8a8f99", cloth: "#e6b422" },
  { id: "a6", skin: SKIN.med, hair: HAIR.red, style: "cap", cap: CAP.yellow, eye: "#c1443c", cloth: "#7a2f2f" },
  { id: "a7", skin: SKIN.deep, hair: HAIR.black, style: "short", cap: CAP.blue, eye: "#5a3d28", cloth: "#2f5f6b" },
  { id: "a8", skin: SKIN.pale, hair: HAIR.blue, style: "bun", cap: CAP.blue, eye: "#3f6fb5", cloth: "#33507a" },
  { id: "a9", skin: SKIN.light, hair: HAIR.brown, style: "ponytail", cap: CAP.red, eye: "#5a3d28", cloth: "#b03a3a" },
  { id: "a10", skin: SKIN.med, hair: HAIR.teal, style: "long", cap: CAP.black, eye: "#3fae9a", cloth: "#2f6b3f" },
  { id: "a11", skin: SKIN.tan, hair: HAIR.black, style: "spiky", cap: CAP.green, eye: "#2fae74", cloth: "#2f6b3f" },
  { id: "a12", skin: SKIN.deep, hair: HAIR.white, style: "cap", cap: CAP.red, eye: "#c9772f", cloth: "#8a5a2f" },
];

export function getAvatar(id: string): AvatarPreset {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0];
}

function Hair({ style, color }: { style: HairStyle; color: string }) {
  const dark = "rgba(0,0,0,0.18)";
  switch (style) {
    case "spiky":
      return (
        <g>
          <path d="M24 40 Q22 15 34 20 Q40 6 50 16 Q60 6 66 20 Q78 15 76 40 Q64 26 50 28 Q36 26 24 40 Z" fill={color} />
          <path d="M31 24 L36 8 L42 22 Z M46 20 L52 6 L57 22 Z M58 22 L64 10 L68 26 Z" fill={color} />
          <path d="M24 40 Q36 26 50 28 Q64 26 76 40 Q64 30 50 32 Q36 30 24 40 Z" fill={dark} />
        </g>
      );
    case "short":
      return (
        <g>
          <path d="M23 42 Q22 16 50 16 Q78 16 77 42 Q66 30 50 30 Q34 30 23 42 Z" fill={color} />
          <path d="M23 42 Q34 32 50 32 Q66 32 77 42 Q66 34 50 34 Q34 34 23 42 Z" fill={dark} />
        </g>
      );
    case "bun":
      return (
        <g>
          <circle cx="50" cy="12" r="9" fill={color} />
          <path d="M23 42 Q22 18 50 18 Q78 18 77 42 Q66 30 50 30 Q34 30 23 42 Z" fill={color} />
        </g>
      );
    case "ponytail":
      return (
        <g>
          <path d="M70 26 Q86 40 80 74 Q74 60 70 44 Z" fill={color} />
          <path d="M23 42 Q22 16 50 16 Q78 16 77 42 Q66 30 50 30 Q34 30 23 42 Z" fill={color} />
          <path d="M70 30 Q82 44 79 68 Q75 54 70 42 Z" fill={dark} />
        </g>
      );
    case "long":
      return (
        <g>
          <path d="M20 40 Q18 82 30 90 L34 44 Z M80 40 Q82 82 70 90 L66 44 Z" fill={color} />
          <path d="M22 42 Q20 14 50 14 Q80 14 78 42 Q66 30 50 30 Q34 30 22 42 Z" fill={color} />
          <path d="M20 40 Q19 70 26 84 L30 46 Z" fill={dark} />
        </g>
      );
    case "cap":
      // apenas franja sob o boné (o boné é desenhado depois)
      return (
        <g>
          <path d="M26 40 Q26 34 32 34 L34 42 Z M74 40 Q74 34 68 34 L66 42 Z" fill={color} />
          <path d="M30 42 Q30 37 50 37 Q70 37 70 42 Q60 39 50 39 Q40 39 30 42 Z" fill={color} />
        </g>
      );
  }
}

// Boné de treinador (estilo Poké) com Poké-marca frontal
function TrainerCap({ color }: { color: string }) {
  return (
    <g>
      {/* copa do boné */}
      <path d="M22 34 Q24 12 50 12 Q76 12 78 34 Q64 26 50 26 Q36 26 22 34 Z" fill={color} />
      <path d="M22 34 Q36 27 50 27 Q64 27 78 34 Q64 30 50 30 Q36 30 22 34 Z" fill="rgba(255,255,255,0.12)" />
      {/* aba */}
      <path d="M18 34 Q30 30 50 30 Q54 30 54 34 Q40 35 24 40 Q18 38 18 34 Z" fill={color} />
      <path d="M18 34 Q30 30 50 30 Q54 30 54 34 Q40 35 24 40 Q18 38 18 34 Z" fill="rgba(0,0,0,0.18)" opacity="0.5" />
      {/* faixa branca frontal */}
      <path d="M24 22 Q50 16 76 22 Q76 27 74 30 Q50 24 26 30 Q24 27 24 22 Z" fill="#f4f4f5" />
      {/* Poké-marca (círculo com meia divisão) */}
      <circle cx="50" cy="23" r="5.2" fill="#f4f4f5" stroke="#c9302c" strokeWidth="1.6" />
      <path d="M44.8 23 h10.4" stroke="#c9302c" strokeWidth="1.6" />
      <circle cx="50" cy="23" r="1.8" fill="#fff" stroke="#c9302c" strokeWidth="1.2" />
    </g>
  );
}

export function TrainerAvatar({ id, size = 64, className = "" }: { id: string; size?: number; className?: string }) {
  const a = getAvatar(id);
  const hasCap = a.style === "cap";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label="Avatar treinador">
      <defs>
        <clipPath id={`clip-${a.id}`}>
          <rect x="0" y="0" width="100" height="100" rx="16" />
        </clipPath>
        <radialGradient id={`bg-${a.id}`} cx="50%" cy="28%" r="85%">
          <stop offset="0%" stopColor="#1b3a5b" />
          <stop offset="100%" stopColor="#0b1622" />
        </radialGradient>
      </defs>

      <g clipPath={`url(#clip-${a.id})`}>
        <rect x="0" y="0" width="100" height="100" fill={`url(#bg-${a.id})`} />

        {/* ombros / jaqueta */}
        <path d="M18 100 Q22 78 40 74 L44 82 Q50 86 56 82 L60 74 Q78 78 82 100 Z" fill={a.cloth} />
        <path d="M44 82 Q50 87 56 82 L52 92 Q50 94 48 92 Z" fill="rgba(0,0,0,0.25)" />
        {/* zíper */}
        <rect x="49" y="76" width="2" height="18" rx="1" fill="rgba(255,255,255,0.25)" />

        {/* pescoço */}
        <rect x="43" y="66" width="14" height="14" rx="4" fill={a.skin} />
        <rect x="43" y="66" width="14" height="5" rx="4" fill="rgba(0,0,0,0.12)" />

        {/* cabeça */}
        <ellipse cx="50" cy="49" rx="22" ry="25" fill={a.skin} />
        <ellipse cx="28" cy="52" rx="3.5" ry="5" fill={a.skin} />
        <ellipse cx="72" cy="52" rx="3.5" ry="5" fill={a.skin} />

        {/* cabelo */}
        <Hair style={a.style} color={a.hair} />

        {/* boné (apenas para estilo cap) */}
        {hasCap && <TrainerCap color={a.cap} />}

        {/* sobrancelhas */}
        <path d="M39 46 q4 -2 8 0" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M53 46 q4 -2 8 0" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.4" strokeLinecap="round" />

        {/* olhos */}
        <ellipse cx="43" cy="52" rx="4" ry="4.3" fill="#fff" />
        <ellipse cx="57" cy="52" rx="4" ry="4.3" fill="#fff" />
        <circle cx="43.4" cy="52.4" r="2.3" fill={a.eye} />
        <circle cx="57.4" cy="52.4" r="2.3" fill={a.eye} />
        <circle cx="43.4" cy="52.4" r="1" fill="#1a1a1f" />
        <circle cx="57.4" cy="52.4" r="1" fill="#1a1a1f" />
        <circle cx="42.5" cy="51.2" r="0.7" fill="#fff" />
        <circle cx="56.5" cy="51.2" r="0.7" fill="#fff" />

        {/* nariz + boca */}
        <path d="M50 55 l-1.5 4 h3 Z" fill="rgba(0,0,0,0.10)" />
        <path d="M45 63 q5 3 10 0" fill="none" stroke="rgba(0,0,0,0.30)" strokeWidth="1.3" strokeLinecap="round" />
      </g>
      <rect x="0.5" y="0.5" width="99" height="99" rx="16" fill="none" stroke="rgba(255,255,255,0.08)" />
    </svg>
  );
}
