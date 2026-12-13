// 網頁版建置後處理：加上「加入主畫面」需要的 manifest、圖示與 iPhone 標籤，並產生 404.html 讓網址重新整理不會失效
import { readFileSync, writeFileSync } from 'node:fs';

const base = (process.env.WEB_BASE ?? '/habi-island').replace(/\/$/, '');
const dist = 'dist';

const manifest = {
  name: '哈比島',
  short_name: '哈比島',
  description: '親子習慣養成：完成小任務，讓自己的小島長大',
  lang: 'zh-Hant-TW',
  start_url: `${base}/`,
  scope: `${base}/`,
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#FFF4DC',
  theme_color: '#FFF4DC',
  icons: [
    { src: `${base}/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: `${base}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
  ],
};
writeFileSync(`${dist}/manifest.webmanifest`, JSON.stringify(manifest, null, 2));

const tags = [
  `<link rel="manifest" href="${base}/manifest.webmanifest">`,
  `<link rel="apple-touch-icon" href="${base}/apple-touch-icon.png">`,
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="哈比島">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
  '<meta name="theme-color" content="#FFF4DC">',
].join('\n    ');

let html = readFileSync(`${dist}/index.html`, 'utf8');
html = html.replace(/<html[^>]*>/, '<html lang="zh-Hant-TW">');
html = html.replace(/<title>.*?<\/title>/, '<title>哈比島</title>');
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1">');
html = html.replace('</head>', `    ${tags}\n  </head>`);
writeFileSync(`${dist}/index.html`, html);
writeFileSync(`${dist}/404.html`, html);
writeFileSync(`${dist}/.nojekyll`, '');
console.log('PWA 設定完成：', base);
