/** WP-12: small typed shell around the existing JavaScript training flow. */
export type ShellRoute = 'home' | 'quiz' | 'result' | 'history' | 'rankings' | 'settings' | 'tools' | 'account';
type NavigationItem = Readonly<{ id: ShellRoute; label: string }>;

const routes: readonly ShellRoute[] = ['home', 'quiz', 'result', 'history', 'rankings', 'settings', 'tools', 'account'];
const primary: readonly NavigationItem[] = [
  { id: 'home', label: 'Konkursy' },
  { id: 'history', label: 'Postępy' },
  { id: 'rankings', label: 'Ranking' },
  { id: 'settings', label: 'Ustawienia' },
  { id: 'account', label: 'Konto' }
];

export function isShellRoute(value: unknown): value is ShellRoute {
  return typeof value === 'string' && routes.includes(value as ShellRoute);
}

export function renderPrimaryNavigation(active: ShellRoute, busy: boolean): string {
  return `<nav aria-label="Główna nawigacja">${primary.map(({ id, label }) =>
    `<button type="button" class="plain ${active === id || (active === 'tools' && id === 'settings') ? 'current' : ''}" data-nav="${id}" ${active === id || (active === 'tools' && id === 'settings') ? 'aria-current="page"' : ''} ${busy ? 'disabled' : ''}>${label}</button>`
  ).join('')}</nav>`;
}

/** Auxiliary static pages never appear in the student's primary navigation. */
export function renderUtilityLinks(): string {
  const tools = [
    ['/descriptive.html', 'Trening odpowiedzi opisowych'],
    ['/matrix.html', 'Matryca Puchacza'],
    ['/alfik-matrix.html', 'Matryca Alfika'],
    ['/kangur-matrix.html', 'Matryca Kangura'],
    ['/leon-matrix.html', 'Matryca LEON'],
    ['/omj-matrix.html', 'Matryca OMJ'],
    ['/olimpus-matrix.html', 'Matryca Olimpus'],
    ['/fenek-matrix.html', 'Matryca Fenka']
  ] as const;
  return `<nav class="utility-links" aria-label="Dodatkowe narzędzia">${tools.map(([url, label]) =>
    `<a href="${url}">${label}</a>`
  ).join('')}</nav>`;
}
