const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WWW = path.join(ROOT, 'www');
const FILES = [
  'index.html',
  'style.css',
  'art.js',
  'audio.js',
  'haptics.js',
  'game.js',
  'manifest.json',
  'sw.js',
  'privacy.html',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png'
];

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });

for (const file of FILES) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(WWW, file));
  }
}
console.log('Prepared www/ with', FILES.length, 'assets');
