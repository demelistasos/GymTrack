// Φτιάχνει όλα τα εικονίδια του ENYO από δύο σχέδια:
//   σκούρο θέμα: design/icon/A-vasiko.svg · ανοιχτό θέμα: design/icon/D-arnitiko.svg (το ίδιο σχέδιο, αντίστροφα χρώματα)
// Χρήση: PLAYWRIGHT=<φάκελος playwright-core> CHROME=<chrome> node scripts/make-icons.js
// Τα εικονίδια Android (ic_launcher_foreground, ic_stat_gymtrack) είναι διανυσματικά και γράφονται με το χέρι.
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const root = path.join(__dirname, '..');
const out = (p, data) => { const f = path.join(root, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
const read = f => fs.readFileSync(path.join(root, 'design/icon', f), 'utf8').trim();
const inner = svg => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const DARK = inner(read('A-vasiko.svg')), LIGHT = inner(read('D-arnitiko.svg'));
const BG = '#0C0E11';
// σχήμα: square = γεμάτο τετράγωνο, rounded = στρογγυλεμένες γωνίες, circle = κύκλος
const icon = (art, shape) => {
  const r = { square: 0, rounded: 30, circle: 60 }[shape];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${r ? `<clipPath id="c"><rect width="120" height="120" rx="${r}"/></clipPath><g clip-path="url(#c)">${art}</g>` : art}</svg>`;
};
const tinted = DARK.replace(/#0C0E11/g, '#000000').replace(/#C4F24A/g, '#FFFFFF');

(async () => {
  out('renderer/logo.svg', icon(DARK, 'rounded') + '\n');
  out('renderer/logo-light.svg', icon(LIGHT, 'rounded') + '\n');

  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const page = await browser.newPage();
  // w×h σε pixels, το εικονίδιο στο κέντρο με πλευρά `size`
  const png = async (file, svg, w, h = w, size = w, bg = 'transparent') => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<body style="margin:0;background:${bg};width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center">${svg.replace('<svg ', `<svg width="${size}" height="${size}" style="display:block" `)}</body>`);
    out(file, await page.screenshot({ omitBackground: bg === 'transparent' }));
  };

  // web / iPhone από Safari (σταθερό, δεν αλλάζει με το θέμα)
  for (const [n, s] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) await png(`renderer/icons/${n}.png`, icon(DARK, 'square'), s, s, s, BG);
  // υπολογιστής: το αρχείο της εφαρμογής και το παράθυρο (αλλάζει με το θέμα, βλ. main.js)
  await png('build/icon.png', icon(DARK, 'rounded'), 1024);
  await png('renderer/icons/desktop-dark.png', icon(DARK, 'rounded'), 256);
  await png('renderer/icons/desktop-light.png', icon(LIGHT, 'rounded'), 256);

  // iPhone / iPad
  const app = 'ios/App/App/Assets.xcassets/AppIcon.appiconset/', splash = 'ios/App/App/Assets.xcassets/Splash.imageset/';
  await png(app + 'AppIcon-512@2x.png', icon(LIGHT, 'square'), 1024, 1024, 1024, '#C4F24A');
  await png(app + 'AppIcon-dark.png', icon(DARK, 'square'), 1024, 1024, 1024, BG);
  await png(app + 'AppIcon-tinted.png', icon(tinted, 'square'), 1024, 1024, 1024, '#000000');
  for (const n of ['', '-1', '-2']) await png(`${splash}splash-2732x2732${n}.png`, icon(DARK, 'rounded'), 2732, 2732, 1000, BG);

  // Android
  const res = 'android/app/src/main/res/';
  await png(res + 'drawable-nodpi/ic_notify_large.png', icon(LIGHT, 'rounded'), 256);
  await png(res + 'drawable-night-nodpi/ic_notify_large.png', icon(DARK, 'rounded'), 256);
  for (const [d, s] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
    await png(`${res}mipmap-${d}/ic_launcher.png`, icon(DARK, 'rounded'), s);
    await png(`${res}mipmap-${d}/ic_launcher_round.png`, icon(DARK, 'circle'), s);
  }
  for (const [d, a, b] of [['mdpi', 480, 320], ['hdpi', 800, 480], ['xhdpi', 1280, 720], ['xxhdpi', 1600, 960], ['xxxhdpi', 1920, 1280]]) {
    const s = Math.round(b * 0.4);
    await png(`${res}drawable-land-${d}/splash.png`, icon(DARK, 'rounded'), a, b, s, BG);
    await png(`${res}drawable-port-${d}/splash.png`, icon(DARK, 'rounded'), b, a, s, BG);
  }
  await png(res + 'drawable/splash.png', icon(DARK, 'rounded'), 480, 320, 128, BG);
  await browser.close();
  console.log('Έτοιμα τα εικονίδια.');
})().catch(e => { console.error(e); process.exit(1); });
