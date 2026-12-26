const AVATAR_TONES = [
  'bg-orange text-ink',
  'bg-ice text-ink',
  'bg-on-coal text-ink',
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
    xs: 'h-7 w-7 text-xs',
    sm: 'h-9 w-9 text-base',
    md: 'h-11 w-11 text-lg',
    lg: 'h-20 w-20 text-4xl',
  }[size] || 'h-9 w-9 text-base';

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-[3px] pt-0.5 font-display font-bold leading-none ${sizeClass} ${tone} ${className}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
