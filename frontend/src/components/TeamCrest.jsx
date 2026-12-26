const TEAM_THEMES = {
  IND: 'bg-orange text-ink',
  AUS: 'bg-ink text-on-coal',
  ENG: 'bg-ice text-ink',
  RSA: 'bg-ink text-on-coal',
  DEFAULT: 'bg-paper-deep text-ink',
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
  const sizeClass = { sm: 'h-9 w-12 text-lg', md: 'h-11 w-14 text-xl', lg: 'h-14 w-[72px] text-2xl' }[size] || 'h-11 w-14 text-xl';

  return (
    <span
      className={`figure inline-flex shrink-0 items-center justify-center rounded-[3px] pt-0.5 ${sizeClass} ${theme} ${active ? 'outline outline-2 outline-offset-2 outline-orange' : ''}`}
      title={name || short}
      aria-hidden="true"
    >
      {short}
    </span>
  );
}
