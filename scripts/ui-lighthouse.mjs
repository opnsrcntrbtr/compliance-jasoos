// Median of 3 Lighthouse 12 runs against the preview build, home page, with the production API blocked.
//   node scripts/ui-lighthouse.mjs [url]
import { execFileSync } from 'node:child_process';
const url = process.argv[2] ?? 'http://localhost:4318/';
for (const preset of ['mobile', 'desktop']) {
  const runs = [0, 1, 2].map(() => {
    const flags = ['--yes', 'lighthouse@12.8.2', url, '--output=json', '--quiet', '--chrome-flags=--headless=new', '--blocked-url-patterns=https://api.play.ainpm.in/*'];
    if (preset === 'desktop') flags.push('--preset=desktop');
    const r = JSON.parse(execFileSync('npx', flags, { maxBuffer: 1 << 28, encoding: 'utf8' }));
    const score = (k) => Math.round(r.categories[k].score * 100);
    return { perf: score('performance'), a11y: score('accessibility'), bp: score('best-practices'), seo: score('seo'), lcp: r.audits['largest-contentful-paint'].numericValue / 1000, cls: r.audits['cumulative-layout-shift'].numericValue };
  });
  const med = (k) => runs.map((x) => x[k]).sort((a, b) => a - b)[1];
  console.log(`${preset}: perf ${med('perf')} a11y ${med('a11y')} bp ${med('bp')} seo ${med('seo')} LCP ${med('lcp').toFixed(2)}s CLS ${med('cls').toFixed(3)}`);
}
