// Golden rule 2: a rule's primary url must be on an official government or regulator host.
// Law-firm and news pages belong in `secondary`. This cannot tell whether a text has been withdrawn.
const OFFICIAL_HOSTS = ['sebi.gov.in', 'rbi.org.in', 'meity.gov.in', 'egazette.gov.in', 'cert-in.org.in', 'indiacode.nic.in', 'irdai.gov.in', 'pib.gov.in'];

export function isOfficialUrl(url: string): boolean {
  let u: URL;
  try { u = new URL(url); } catch { return false; }
  return u.protocol === 'https:' && OFFICIAL_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
}
