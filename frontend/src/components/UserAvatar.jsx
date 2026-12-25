const AVATAR_TONES = [
  'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  'bg-sky-500/20 text-sky-300 border-sky-500/40',
  'bg-amber-500/20 text-amber-300 border-amber-500/40',
  'bg-violet-500/20 text-violet-300 border-violet-500/40',
  'bg-rose-500/20 text-rose-300 border-rose-500/40',
  'bg-teal-500/20 text-teal-300 border-teal-500/40',
];

function hashName(name = '') {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) % 997;
  }
  return Math.abs(h);
}

export function getInitials(name = 'Fan') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'F';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function UserAvatar({ name = 'Fan', size = 'sm', className = '' }) {
  const tone = AVATAR_TONES[hashName(name) % AVATAR_TONES.length];
  const sizeClass = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-10 w-10 text-xs',
    lg: 'h-14 w-14 text-base',
  }[size] || 'h-8 w-8 text-[11px]';

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full border font-display font-bold ${sizeClass} ${tone} ${className}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
