const TEAM_THEMES = {
  IND: { bg: 'from-sky-500/25 to-blue-700/30', border: 'border-sky-400/50', text: 'text-sky-200', dot: 'bg-sky-400' },
  AUS: { bg: 'from-amber-400/25 to-yellow-600/30', border: 'border-amber-400/50', text: 'text-amber-200', dot: 'bg-amber-400' },
  ENG: { bg: 'from-rose-500/25 to-red-700/30', border: 'border-rose-400/50', text: 'text-rose-200', dot: 'bg-rose-400' },
  RSA: { bg: 'from-emerald-500/25 to-green-700/30', border: 'border-emerald-400/50', text: 'text-emerald-200', dot: 'bg-emerald-400' },
  DEFAULT: { bg: 'from-emerald-500/20 to-slate-700/30', border: 'border-emerald-500/40', text: 'text-emerald-200', dot: 'bg-emerald-400' },
};

export function inferTeamCode(nameOrCode = '') {
  const s = String(nameOrCode).trim().toUpperCase();
  if (s.length <= 4 && s.length >= 2) return s;
  if (s.includes('INDIA')) return 'IND';
  if (s.includes('AUSTRALIA')) return 'AUS';
  if (s.includes('ENGLAND')) return 'ENG';
  if (s.includes('SOUTH AFRICA')) return 'RSA';
  return s.slice(0, 3) || 'TM';
}

export default function TeamCrest({ code, name, size = 'md', active = false }) {
  const short = code ? String(code).toUpperCase().slice(0, 3) : inferTeamCode(name);
  const theme = TEAM_THEMES[short] || TEAM_THEMES.DEFAULT;

  const sizeClass = {
    sm: 'h-8 w-8 text-[10px] rounded-lg',
    md: 'h-11 w-11 text-xs rounded-xl',
    lg: 'h-14 w-14 text-sm rounded-2xl',
  }[size] || 'h-11 w-11 text-xs rounded-xl';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center border bg-gradient-to-br font-display font-bold tracking-wide shadow-md ${sizeClass} ${theme.bg} ${theme.border} ${theme.text} ${
        active ? 'ring-2 ring-emerald-400/50 ring-offset-2 ring-offset-obsidian-950' : ''
      }`}
      title={name || short}
      aria-hidden="true"
    >
      {short}
      {active && (
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-obsidian-950 bg-emerald-400" />
      )}
    </div>
  );
}
