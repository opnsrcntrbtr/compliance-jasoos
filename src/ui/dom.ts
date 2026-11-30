type Attrs = Record<string, string | number | boolean | EventListener | undefined>;
type Child = Node | string | null | undefined | false;

/** Tiny element helper: h('button', { class: 'x', onclick: fn }, 'Label'). Text is always set as text, never HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(c));
  return el;
}

export function link(href: string, text: string): HTMLAnchorElement {
  return h('a', { href, target: '_blank', rel: 'noopener' }, text);
}

export function announce(msg: string): void {
  const live = document.getElementById('live');
  if (live) { live.textContent = ''; setTimeout(() => (live.textContent = msg), 30); }
}

/** replaceChildren, skipping null/false children. */
export function fill(el: Element, ...kids: (Node | string | null | undefined | false)[]): void {
  el.replaceChildren(...kids.filter((k): k is Node | string => k !== null && k !== undefined && k !== false));
}

/** WAI-ARIA tabs pattern: the tab to move to for a key, or null if the key is not a tab key. */
export function tabIndexForKey(key: string, i: number, n: number): number | null {
  if (key === 'ArrowRight') return (i + 1) % n;
  if (key === 'ArrowLeft') return (i - 1 + n) % n;
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  return null;
}

/** After a screen change, if focus fell to the page, put it on the new screen's heading. */
export function focusHeading(root: ParentNode): void {
  if (document.activeElement && document.activeElement !== document.body) return;
  const h1 = root.querySelector<HTMLElement>('h1');
  if (!h1) return;
  h1.setAttribute('tabindex', '-1');
  h1.focus({ preventScroll: true });
}

/** Label on the evidence board's proof tray. */
export const proofTrayText = (pinned: number): string =>
  pinned ? `Proof: ${pinned} card${pinned === 1 ? '' : 's'} pinned` : 'Proof: pin the cards that show the breach';

/** Progress line above the evidence cards. Counts all evidence; never says which cards are proof. */
export const boardStatusText = (found: number, total: number): string =>
  found < total ? `Evidence found: ${found} of ${total}. Question the witnesses to turn up more.` : `All ${total} pieces of evidence found. Pin the ones that show the breach.`;

/** What the accusation still needs, or what it is ready with. */
export const accuseStatusText = (culprit: string, rule: string, pinned: number): string => {
  const missing = [culprit ? '' : 'name who is accountable', rule ? '' : 'pick a rule', pinned ? '' : 'pin a card'].filter(Boolean);
  if (!missing.length) return `Ready: ${pinned} card${pinned === 1 ? '' : 's'} pinned.`;
  const last = missing.pop()!;
  return `To accuse: ${missing.length ? `${missing.join(', ')} and ` : ''}${last}.`;
};
