// Builds the contact files, and the QR codes once the site has an address.
//   node scripts/build-assets.mjs                      contact files only
//   SITE_URL=https://example.vercel.app node scripts/build-assets.mjs   also QR codes
// Output goes to <dir>/assets (default: prototypes). Phone number is deliberately absent until given.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import QRCode from 'qrcode';

const dir = new URL(`../${process.argv[2] || 'prototypes'}/assets/`, import.meta.url);
const SITE = (process.env.SITE_URL || '').replace(/\/+$/, '');
const EVENT = { tag: '9dec', note: 'Met on 09 Dec 2026 at Jamf Nation Live - Mumbai.' };

const fold = line => {
  const out = [];
  for (let i = 0; i < line.length; i += i ? 74 : 75) out.push((i ? ' ' : '') + line.slice(i, i + (i ? 74 : 75)));
  return out.join('\r\n');
};
const photo = readFileSync(new URL('../assets-src/vcf-photo.jpg', import.meta.url)).toString('base64');

const vcard = note => [
  'BEGIN:VCARD',
  'VERSION:3.0',
  'N:Boga;Balaji;Praneeth;;',
  'FN:Balaji Praneeth Boga',
  'ORG:Conquer Technologies',
  'TITLE:Chief Technical Architect',
  'EMAIL;TYPE=INTERNET,WORK:balaji.b@vconquer.com',
  'URL;TYPE=LinkedIn:https://www.linkedin.com/in/balajipraneethboga/',
  'X-SOCIALPROFILE;TYPE=linkedin:https://www.linkedin.com/in/balajipraneethboga/',
  ...(SITE ? [`URL;TYPE=Website:${SITE}/`] : []),
  ...(note ? [`NOTE:${note}`] : []),
  `PHOTO;ENCODING=b;TYPE=JPEG:${photo}`,
  'END:VCARD'
].map(fold).join('\r\n') + '\r\n';

writeFileSync(new URL('balaji-boga.vcf', dir), vcard(''));
writeFileSync(new URL(`balaji-boga-${EVENT.tag}.vcf`, dir), vcard(EVENT.note));
console.log('contact files written');

if (SITE) {
  const opts = { margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1f2328ff', light: '#ffffffff' } };
  // Shown by "Show QR code": the clean address, for passing the page on.
  writeFileSync(new URL('qr.svg', dir), await QRCode.toString(`${SITE}/`, { ...opts, type: 'svg' }));
  // For the owner's phone at the event: carries the "met" tag.
  const ev = new URL('../event/', import.meta.url);
  mkdirSync(ev, { recursive: true });
  await QRCode.toFile(new URL(`qr-event-${EVENT.tag}.png`, ev).pathname, `${SITE}/?met=${EVENT.tag}`, { ...opts, width: 1080 });
  console.log('QR codes written for', SITE);
}
