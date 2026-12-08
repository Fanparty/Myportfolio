// Turns the chosen prototype into the deployable site folder. Deploys nothing.
//   node scripts/make-site.mjs a https://<address>
// Writes site/ (index.html, assets, vercel.json, link-preview image) and event/qr-event-9dec.png.
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const [d, raw] = process.argv.slice(2);
if (!/^[ae]$/.test(d || '') || !/^https:\/\/[^/]+/.test(raw || '')) {
  console.error('usage: node scripts/make-site.mjs <a|e> https://<address>');
  process.exit(1);
}
const U = raw.replace(/\/+$/, '');
const root = new URL('../', import.meta.url).pathname;
const proto = root + 'prototypes/', site = root + 'site/';

rmSync(site, { recursive: true, force: true });
mkdirSync(site + 'assets/fonts', { recursive: true });

const meta = [
  `<link rel="canonical" href="${U}/">`,
  `<meta property="og:url" content="${U}/">`,
  `<meta property="og:image" content="${U}/assets/og.png">`,
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta property="og:image:alt" content="Balaji Boga, Chief Technical Architect, Conquer Technologies">',
  '<meta name="twitter:card" content="summary_large_image">'
].join('\n');
writeFileSync(site + 'index.html', readFileSync(proto + `${d}.html`, 'utf8').replace('<!--SITE_META-->', meta));

const fonts = d === 'a' ? ['archivo-400-800.woff2'] : ['redhat-display-700-800.woff2', 'redhat-text-400-600.woff2'];
for (const f of fonts) cpSync(proto + 'assets/fonts/' + f, site + 'assets/fonts/' + f);
for (const f of d === 'a' ? ['photo.jpg', 'photo-320.jpg'] : ['avatar.jpg']) cpSync(proto + 'assets/' + f, site + 'assets/' + f);

execFileSync(process.execPath, [root + 'scripts/build-assets.mjs', 'site'], { env: { ...process.env, SITE_URL: U }, stdio: 'inherit' });

writeFileSync(site + 'vercel.json', JSON.stringify({
  headers: [
    { source: '/(.*)\\.vcf', headers: [{ key: 'Content-Type', value: 'text/vcard; charset=utf-8' }, { key: 'Content-Disposition', value: 'inline; filename="balaji-boga.vcf"' }] },
    { source: '/assets/fonts/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }
  ]
}, null, 2) + '\n');

// Link preview: a 1200 x 630 card in the chosen design's type and colour.
const A = d === 'a';
const card = `<!DOCTYPE html><html><head><style>
@font-face{font-family:F;src:url(${A ? 'fonts/archivo-400-800.woff2' : 'fonts/redhat-display-700-800.woff2'});font-weight:400 800;${A ? 'font-stretch:75% 125%;' : ''}}
@font-face{font-family:T;src:url(${A ? 'fonts/archivo-400-800.woff2' : 'fonts/redhat-text-400-600.woff2'});font-weight:400 600;${A ? 'font-stretch:75% 125%;' : ''}}
body{margin:0;width:1200px;height:630px;background:#fff;color:${A ? '#1f2328' : '#16181d'};display:grid;grid-template-columns:1fr 360px;gap:64px;align-items:center;padding:0 80px;box-sizing:border-box;font-family:T}
h1{font:800 ${A ? '104px/.9' : '88px/1'} F;${A ? 'font-stretch:125%;' : 'letter-spacing:-.02em;'}margin:0}
p{margin:22px 0 0;font-size:28px;color:#575e67}
b{display:block;margin-top:14px;font:700 40px/1.12 F;color:${A ? '#1f2328' : '#2b3bff'}}
img{width:360px;height:${A ? 450 : 360}px;object-fit:cover;${A ? 'outline:2px solid #1f2328;outline-offset:10px' : 'border-radius:50%'}}
</style></head><body><div><h1>Balaji${A ? '<br>' : ' '}Boga</h1><p>Chief Technical Architect, Conquer Technologies</p><b>I lead the team building Conquer's in-house technology ecosystem.</b></div>
<img src="${A ? 'photo.jpg' : 'avatar.jpg'}"></body></html>`;
writeFileSync(site + 'assets/_og.html', card);
const b = await chromium.launch({ channel: 'chrome', args: ['--allow-file-access-from-files'] });
const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
await pg.goto('file://' + site + 'assets/_og.html');
await pg.evaluate(() => document.fonts.ready);
await pg.screenshot({ path: site + 'assets/og.png' });
await b.close();
rmSync(site + 'assets/_og.html');
console.log('site/ ready for', U);
