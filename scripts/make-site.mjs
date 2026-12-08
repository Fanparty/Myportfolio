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
  '<meta property="og:image:alt" content="Balaji Praneeth Boga, Chief Technical Architect, Conquer Technologies">',
  '<meta name="twitter:card" content="summary_large_image">',
  '<link rel="icon" href="/favicon.ico" sizes="32x32">',
  '<link rel="icon" href="/assets/icon-192.png" type="image/png" sizes="192x192">',
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png">'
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
</style></head><body><div><h1>Balaji${A ? '<br>' : ' '}Praneeth Boga</h1><p>Chief Technical Architect, Conquer Technologies</p><b>I lead the team building Conquer's in-house technology ecosystem.</b></div>
<img src="${A ? 'photo.jpg' : 'avatar.jpg'}"></body></html>`;
writeFileSync(site + 'assets/_og.html', card);
const b = await chromium.launch({ channel: 'chrome', args: ['--allow-file-access-from-files'] });
const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
await pg.goto('file://' + site + 'assets/_og.html');
await pg.evaluate(() => document.fonts.ready);
await pg.screenshot({ path: site + 'assets/og.png' });
rmSync(site + 'assets/_og.html');

// Tab and home-screen icons: a white B in the headline font on the design's colour.
const icon = (s, round) => `<!DOCTYPE html><html><head><style>
@font-face{font-family:F;src:url(${A ? 'fonts/archivo-400-800.woff2' : 'fonts/redhat-display-700-800.woff2'});font-weight:400 800;${A ? 'font-stretch:75% 125%;' : ''}}
html,body{margin:0;background:transparent}
div{width:${s}px;height:${s}px;border-radius:${round ? Math.round(s * .22) : 0}px;background:${A ? '#1f2328' : 'linear-gradient(135deg,#2b3bff,#7c5cff)'};color:#fff;display:grid;place-items:center;font:800 ${Math.round(s * .72)}px/1 F;${A ? 'font-stretch:125%;' : ''}}
</style></head><body><div>B</div></body></html>`;
const shot = async (s, round, path) => {
  writeFileSync(site + 'assets/_icon.html', icon(s, round));
  const p = await b.newPage({ viewport: { width: s, height: s } });
  await p.goto('file://' + site + 'assets/_icon.html');
  await p.evaluate(() => document.fonts.ready);
  const buf = await p.screenshot({ path, omitBackground: true });
  await p.close();
  return buf;
};
const png16 = await shot(16, true), png32 = await shot(32, true);
await shot(192, true, site + 'assets/icon-192.png');
await shot(180, false, site + 'apple-touch-icon.png'); // iPhone rounds the corners itself
// favicon.ico: an icon directory holding the 16 and 32 px PNGs
const ico = imgs => {
  const head = Buffer.alloc(6 + 16 * imgs.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4);
  let off = head.length;
  imgs.forEach(([s, buf], i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(s, e); head.writeUInt8(s, e + 1); head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(buf.length, e + 8); head.writeUInt32LE(off, e + 12); off += buf.length;
  });
  return Buffer.concat([head, ...imgs.map(x => x[1])]);
};
writeFileSync(site + 'favicon.ico', ico([[16, png16], [32, png32]]));
rmSync(site + 'assets/_icon.html');
await b.close();
console.log('site/ ready for', U);
