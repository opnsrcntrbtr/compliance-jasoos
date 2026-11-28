// Codenames are built only from these lists, so no one can type a name onto the shared board.
// The leaderboard server checks the same lists. Keep the words neutral: no people, places or brands.
// Hinglish codenames: an Indian word (monsoon, landscape, detective slang or a tree) plus an Indian bird
// or animal in English, e.g. "Khufiya Falcon 58" (khufiya: secret). No religious words, no real people.
export const CODE_A = [
  'Palash', 'Gulmohar', 'Nukkad', 'Jamun', 'Raaz', 'Barsaat', 'Saboot', 'Bunder', 'Kohra', 'Tehqiqat',
  'Suraag', 'Jheel', 'Baadal', 'Mitti', 'Ghat', 'Neem', 'Khabri', 'Galli', 'Amaltas', 'Boond',
  'Toofan', 'Imli', 'Kinara', 'Chalaak', 'Chaukas', 'Mausam', 'Jasoos', 'Bijli', 'Khufiya', 'Chowk',
] as const;
export const CODE_B = [
  'Heron', 'Kestrel', 'Mongoose', 'Owl', 'Falcon', 'Lynx', 'Otter', 'Drongo', 'Gecko', 'Pangolin',
  'Jackal', 'Blackbuck', 'Barbet', 'Kingfisher', 'Civet', 'Egret', 'Ibex', 'Hornbill', 'Marten', 'Sparrow',
  'Sunbird', 'Magpie', 'Tortoise', 'Wolf', 'Crane', 'Bulbul', 'Mynah', 'Fox', 'Hare', 'Langur',
] as const;
/** What the Indian words mean, shown as a tooltip. */
export const MEANINGS: Record<string, string> = {
  Palash: 'flame-of-the-forest tree', Gulmohar: 'flame tree', Nukkad: 'street corner', Jamun: 'Java plum', Raaz: 'secret',
  Barsaat: 'rain', Saboot: 'proof', Bunder: 'harbour', Kohra: 'fog', Tehqiqat: 'investigation', Suraag: 'clue', Jheel: 'lake',
  Baadal: 'cloud', Mitti: 'earth, soil', Ghat: 'hill pass, steps to water', Neem: 'neem tree', Khabri: 'informant', Galli: 'lane',
  Amaltas: 'golden shower tree', Boond: 'raindrop', Toofan: 'storm', Imli: 'tamarind', Kinara: 'shore', Chalaak: 'clever',
  Chaukas: 'alert', Mausam: 'weather', Jasoos: 'detective', Bijli: 'lightning', Khufiya: 'secret, undercover', Chowk: 'square',
};
/** Codename words before v0.6. Old codenames map one-to-one onto the new lists (same position, same number). */
export const LEGACY_A = ['Saffron', 'Ember', 'Lantern', 'Velvet', 'Cipher', 'Monsoon', 'Inkwell', 'Brass', 'Midnight', 'Ledger', 'Quill', 'Teal', 'Fogbound', 'Copper', 'Marble', 'Ashen', 'Signal', 'Gaslight', 'Indigo', 'Rainward', 'Smoke', 'Amber', 'Silver', 'Graphite', 'Lamplit', 'Paper', 'Iron', 'Tidal', 'Hushed', 'Cobalt'] as const;
export const LEGACY_B = ['Heron', 'Kestrel', 'Mongoose', 'Owl', 'Falcon', 'Lynx', 'Otter', 'Raven', 'Gecko', 'Pangolin', 'Jackal', 'Stag', 'Badger', 'Kingfisher', 'Civet', 'Egret', 'Ibex', 'Hornbill', 'Marten', 'Sparrow', 'Ferret', 'Magpie', 'Tortoise', 'Wolf', 'Crane', 'Bulbul', 'Mynah', 'Fox', 'Hare', 'Langur'] as const;

export const CODENAME_RE = /^([A-Z][a-z]+) ([A-Z][a-z]+) (\d{2})$/;

/** Map a pre-v0.6 codename to its new form; anything else is returned unchanged. */
export function migrateCodename(s: string): string {
  const m = /^([A-Z][a-z]+) ([A-Z][a-z]+) (\d{2})$/.exec(s);
  if (!m) return s;
  const a = (LEGACY_A as readonly string[]).indexOf(m[1]);
  const b = (LEGACY_B as readonly string[]).indexOf(m[2]);
  if (a < 0 || b < 0 || ((CODE_A as readonly string[]).includes(m[1]) && (CODE_B as readonly string[]).includes(m[2]))) return s;
  return `${CODE_A[a]} ${CODE_B[b]} ${m[3]}`;
}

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
  { min: 0, title: 'Khabri (Informant)' },
  { min: 100, title: 'Hawaldar (Constable)' },
  { min: 250, title: 'Jasoos (Detective)' },
  { min: 450, title: 'Daroga (Inspector)' },
  { min: 650, title: 'Bada Jasoos (Chief Detective)' },
] as const;

export function rankFor(total: number): { title: string; next?: { title: string; at: number } } {
  let i = 0;
  for (let k = 0; k < RANKS.length; k++) if (total >= RANKS[k].min) i = k;
  const nx = RANKS[i + 1];
  return { title: RANKS[i].title, next: nx ? { title: nx.title, at: nx.min } : undefined };
}

/** "Bada Jasoos (Chief Detective)" -> "BJ" for the rank badge. */
export const rankInitials = (title: string): string => title.split(' (')[0].split(' ').map((w) => w[0]).join('');
