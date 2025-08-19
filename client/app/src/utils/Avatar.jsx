function stringToHsl(str, s = 55, l = 45) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  const h = Math.abs(hash) % 360;
  return `hsl(${h} ${s}% ${l}%)`;
}

export function Avatar({ user, size = 28, className = "" }) {
  const name = user?.firstName || user?.email || "User";
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(s => s[0]?.toUpperCase())
    .join("") || "U";
  const bg = stringToHsl(name);

  if (user?.photoURL) {
    return (
      <img
        src={user.photoURL}
        alt={`${name} avatar`}
        width={size}
        height={size}
        className={`rounded-full object-cover ring-1 ring-black/10 ${className}`}
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size, backgroundColor: bg }}
      className={`rounded-full grid place-items-center text-white text-[11px] font-semibold select-none ring-1 ring-black/10 ${className}`}
      aria-hidden="true"
      title={name}
    >
      {initials}
    </div>
  );
}
