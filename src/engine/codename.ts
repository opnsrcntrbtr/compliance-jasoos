// Codenames are built only from these lists, so no one can type a name onto the shared board.
// The leaderboard server checks the same lists. Keep the words neutral: no people, places or brands.
export const CODE_A = [
  'Saffron', 'Ember', 'Lantern', 'Velvet', 'Cipher', 'Monsoon', 'Inkwell', 'Brass', 'Midnight', 'Ledger',
  'Quill', 'Teal', 'Fogbound', 'Copper', 'Marble', 'Ashen', 'Signal', 'Gaslight', 'Indigo', 'Rainward',
  'Smoke', 'Amber', 'Silver', 'Graphite', 'Lamplit', 'Paper', 'Iron', 'Tidal', 'Hushed', 'Cobalt',
] as const;
export const CODE_B = [
  'Heron', 'Kestrel', 'Mongoose', 'Owl', 'Falcon', 'Lynx', 'Otter', 'Raven', 'Gecko', 'Pangolin',
  'Jackal', 'Stag', 'Badger', 'Kingfisher', 'Civet', 'Egret', 'Ibex', 'Hornbill', 'Marten', 'Sparrow',
  'Ferret', 'Magpie', 'Tortoise', 'Wolf', 'Crane', 'Bulbul', 'Mynah', 'Fox', 'Hare', 'Langur',
] as const;

export const CODENAME_RE = /^([A-Z][a-z]+) ([A-Z][a-z]+) (\d{2})$/;

export function isCodename(s: unknown): s is string {
  if (typeof s !== 'string') return false;
  const m = CODENAME_RE.exec(s);
  return !!m && (CODE_A as readonly string[]).includes(m[1]) && (CODE_B as readonly string[]).includes(m[2]);
}

export function randomCodename(rand: () => number = Math.random): string {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  return `${pick(CODE_A)} ${pick(CODE_B)} ${String(10 + Math.floor(rand() * 90))}`;
}

/** Rank titles rise with the total of best scores across cases. */
export const RANKS = [
  { min: 0, title: 'Rookie' },
  { min: 100, title: 'Clerk' },
  { min: 250, title: 'Inspector' },
  { min: 450, title: 'Examiner' },
  { min: 650, title: 'Chief Examiner' },
] as const;

export function rankFor(total: number): { title: string; next?: { title: string; at: number } } {
  let i = 0;
  for (let k = 0; k < RANKS.length; k++) if (total >= RANKS[k].min) i = k;
  const nx = RANKS[i + 1];
  return { title: RANKS[i].title, next: nx ? { title: nx.title, at: nx.min } : undefined };
}
