// RpgXpDial.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";

type Rarity = "common" | "rare" | "epic" | "legendary";

type Props = {
  /** 0..1 into the current level */
  value: number;
  /** current level number to display */
  level: number;
  size?: number;
  strokeWidth?: number;
  segments?: number;
  /** Force a rarity; if omitted, rarityByLevel (or default mapping) is used */
  rarity?: Rarity;
  /** Provide your own level→rarity mapping; default uses common/rare/epic/legendary tiers */
  rarityByLevel?: (level: number) => Rarity;
  label?: string;             // e.g. "XP"
  animateGain?: boolean;      // pulse glow on value increase
  recentGain?: number | null; // show "+N XP" floater
  className?: string;
};

const defaultRarityMap = (lvl: number): Rarity =>
  lvl >= 10 ? "legendary" : lvl >= 8 ? "epic" : lvl >= 5 ? "rare" : "common";

export default function RpgXpDial({
  value,
  level,
  size = 140,
  strokeWidth = 12,
  segments = 24,
  rarity,
  rarityByLevel = defaultRarityMap,
  label = "XP",
  animateGain = true,
  recentGain = null,
  className = "",
}: Props) {
  const clamped = Math.max(0, Math.min(1, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  // decide rarity (explicit prop wins; else derive from level)
  const currentRarity: Rarity = rarity ?? rarityByLevel(level);

  const theme = useMemo(() => {
    switch (currentRarity) {
      case "legendary":
        return { from: "#F59E0B", to: "#FDE68A", glow: "drop-shadow(0 0 14px rgba(245,158,11,0.7))", tick: "#FBBF24" };
      case "epic":
        return { from: "#8B5CF6", to: "#EC4899", glow: "drop-shadow(0 0 14px rgba(139,92,246,0.65))", tick: "#A78BFA" };
      case "rare":
        return { from: "#22D3EE", to: "#3B82F6", glow: "drop-shadow(0 0 12px rgba(59,130,246,0.55))", tick: "#60A5FA" };
      default: // common
        return { from: "#34D399", to: "#A7F3D0", glow: "drop-shadow(0 0 10px rgba(52,211,153,0.5))", tick: "#6EE7B7" };
    }
  }, [currentRarity]);

  const prevValue = useRef(clamped);
  const prevLevel = useRef(level);
  const arcRef = useRef<SVGCircleElement>(null);
  const burstRef = useRef<SVGCircleElement>(null);

  // pulse when XP increases
  useEffect(() => {
    if (!animateGain || !arcRef.current) { prevValue.current = clamped; return; }
    if (clamped > prevValue.current) {
      arcRef.current.animate(
        [
          { filter: "drop-shadow(0 0 0 rgba(0,0,0,0))" },
          { filter: theme.glow, offset: 0.5 },
          { filter: "drop-shadow(0 0 0 rgba(0,0,0,0))" },
        ],
        { duration: 600, easing: "ease-out" }
      );
    }
    prevValue.current = clamped;
  }, [clamped, animateGain, theme.glow]);

  // burst when level increases
  useEffect(() => {
    if (level > prevLevel.current && burstRef.current) {
      const el = burstRef.current;
      el.animate(
        [
          { transform: "scale(0.9)", opacity: 0.7 },
          { transform: "scale(1.25)", opacity: 0 },
        ],
        { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)" }
      );
    }
    prevLevel.current = level;
  }, [level]);

  // XP gain floater
  const [showFloater, setShowFloater] = useState(false);
  useEffect(() => {
    if (recentGain && recentGain > 0) {
      setShowFloater(true);
      const t = setTimeout(() => setShowFloater(false), 900);
      return () => clearTimeout(t);
    }
  }, [recentGain]);

  // tick marks
  const ticks = Array.from({ length: segments }, (_, i) => {
    const a = (i / segments) * 2 * Math.PI - Math.PI / 2;
    const rOuter = radius + strokeWidth * 0.55;
    const rInner = rOuter - 6;
    return {
      x1: size / 2 + rInner * Math.cos(a),
      y1: size / 2 + rInner * Math.sin(a),
      x2: size / 2 + rOuter * Math.cos(a),
      y2: size / 2 + rOuter * Math.sin(a),
    };
  });

  // how many ticks are "filled" by progress
  const filledTicks = Math.floor(clamped * segments);

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="rotate-[-90deg]">
        <defs>
          <linearGradient id="rpgGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={theme.from} />
            <stop offset="100%" stopColor={theme.to} />
          </linearGradient>
        </defs>

        {/* level-up burst ring (animated via Web Animations) */}
        <circle
          ref={burstRef}
          cx={size / 2}
          cy={size / 2}
          r={radius + strokeWidth * 0.65}
          stroke={theme.from}
          strokeWidth={2}
          fill="none"
          opacity={0}
        />

        {/* faint outer halo */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius + strokeWidth * 0.4}
          fill="none"
          stroke={theme.from}
          strokeOpacity="0.15"
          strokeWidth={2}
        />

        {/* track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={strokeWidth}
          fill="none"
        />

        {/* tick marks with filled progress */}
        {ticks.map((t, idx) => {
          const filled = idx < filledTicks;
          return (
            <line
              key={idx}
              x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
              stroke={filled ? theme.tick : theme.tick}
              strokeOpacity={filled ? 0.9 : 0.35}
              strokeWidth={idx % 6 === 0 ? 2 : 1}
            />
          );
        })}

        {/* progress arc */}
        <circle
          ref={arcRef}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#rpgGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ filter: theme.glow as any }}
          fill="none"
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>

      {/* center medallion */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="relative rounded-full shadow-inner"
          style={{
            width: "62%",
            height: "62%",
            background: "radial-gradient(55% 55% at 50% 45%, rgba(255,255,255,0.2), rgba(17,24,39,0.9))",
            boxShadow: "inset 0 6px 18px rgba(0,0,0,0.55)",
          }}
        >
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <div className="text-[10px] uppercase tracking-wide text-gray-300">{label}</div>
            <div className="text-2xl font-extrabold text-white drop-shadow">{level}</div>
            <div className="text-[10px] text-gray-400 mt-0.5">{Math.round(clamped * 100)}%</div>
            {/* rarity tag */}
          </div>
          {/* top highlight */}
          <div
            className="absolute -top-1 left-1/2 -translate-x-1/2 w-10 h-2 rounded-full blur-[2px] opacity-60"
            style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)" }}
          />
        </div>
      </div>

      {/* XP gain floater */}
      {showFloater && recentGain && recentGain > 0 && (
        <div
          className="pointer-events-none absolute text-xs font-bold text-white"
          style={{
            animation: "xpFloat 0.9s ease-out forwards",
            textShadow: "0 2px 6px rgba(0,0,0,0.5)",
          }}
        >
          +{recentGain} XP
        </div>
      )}

      {/* keyframes for floater (inline CSS) */}
      <style>{`
        @keyframes xpFloat {
          0%   { transform: translateY(6px); opacity: 0; }
          20%  { opacity: 1; }
          100% { transform: translateY(-18px); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
