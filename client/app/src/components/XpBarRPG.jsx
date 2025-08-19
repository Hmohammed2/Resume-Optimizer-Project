// --- RPG XP BAR -------------------------------------------------------------
function XpBarRPG({
  ratio = 0,                 // 0..1
  level = 0,
  into = 0,                  // XP into current level
  toNext = 0,                // XP to next level
  isPro = false,
  compact = false,           // smaller height for tight spaces
}) {
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  const xpLeft = Math.max(0, toNext); // guard against negatives

  // Colors
  const track = "bg-slate-200/70 dark:bg-slate-700/60";
  const fill = isPro
    ? "from-yellow-400 via-amber-400 to-yellow-500"
    : "from-indigo-500 via-blue-500 to-cyan-400";

  // Subtle glassy border
  const frame =
    "rounded-full ring-1 " +
    (isPro ? "ring-yellow-400/70" : "ring-slate-300/70 dark:ring-slate-600/70");

  // Height
  const h = compact ? "h-2.5" : "h-3.5";

  // Segment marks (every 10%)
  const segments = Array.from({ length: 9 }, (_, i) => (i + 1) * 10);

  return (
    <div className="flex items-center gap-2 min-w-[200px]">
      {/* Level medallion */}
      <div
        className={
          "shrink-0 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded-full " +
          (isPro
            ? "bg-yellow-100 text-yellow-900 ring-1 ring-yellow-400"
            : "bg-slate-100 text-slate-700 ring-1 ring-slate-300")
        }
      >
        Lv {level}
      </div>

      {/* XP wrapper so we can place top/bottom labels */}
      <div className="relative w-full">
        {/* Bar */}
        <div
          className={`relative w-full ${h} ${frame} ${track} overflow-hidden`}
          aria-label="XP progress to next level"
        >
          {/* Fill */}
          <div
            className={`absolute left-0 top-0 h-full bg-gradient-to-r ${fill} transition-all duration-500 ease-out`}
            style={{ width: `${pct}%` }}
          />

          {/* Shimmer */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(120deg, transparent 0%, rgba(255,255,255,0.35) 20%, transparent 40%)",
              transform: "translateX(-100%)",
              animation: "xpShimmer 2.2s infinite",
            }}
          />

          {/* Segment ticks */}
          {segments.map((s) => (
            <div
              key={s}
              className="absolute top-0 bottom-0 w-px bg-white/50 dark:bg-white/20"
              style={{ left: `${s}%` }}
            />
          ))}

          {/* Edge gloss */}
          <div className="absolute inset-0 rounded-full ring-1 ring-black/5" />
        </div>

        {/* Top label: XP left (follows the progress) */}
        {!compact && (
          <div
            className={
              "absolute -top-5.5 text-[10px] px-2 py-0.5 rounded-full shadow " +
              (isPro
                ? "bg-yellow-50 text-yellow-900 ring-1 ring-yellow-300"
                : "bg-white text-slate-700 ring-1 ring-slate-200")
            }
            style={{ left: 0 }}
          >
            {into} XP
          </div>
        )}

        {/* Bottom-right label: XP left to next level, justified to end */}
        <div
          className={
            "absolute -bottom-5 right-0 text-[10px] " +
            (isPro ? "text-yellow-700" : "text-slate-500")
          }
        >
          {xpLeft} XP to next level
        </div>
      </div>

      {/* Pro crown / Free star */}
      <div
        className={
          "shrink-0 text-xs " +
          (isPro
            ? "text-yellow-500 drop-shadow-[0_0_6px_rgba(250,204,21,0.6)]"
            : "text-slate-400")
        }
        title={isPro ? "Pro bonus visuals" : "Free"}
      >
        {isPro ? "👑" : "★"}
      </div>

      {/* Keyframes */}
      <style>{`
        @keyframes xpShimmer {
          0% { transform: translateX(-100%); }
          60% { transform: translateX(120%); }
          100% { transform: translateX(120%); }
        }
      `}</style>
    </div>
  );
}

export default XpBarRPG;
