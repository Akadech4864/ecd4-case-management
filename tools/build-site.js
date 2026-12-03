#!/usr/bin/env node
/* รอบ 71 ขั้น 5: สร้างหน้าเว็บสำหรับ GitHub Pages จาก frontend/ (ซอร์สชุดเดียวกับหน้าเว็บบน GAS)
   ใช้: node tools/build-site.js [--out site]        (ค่าแวดล้อม API_URL = ที่อยู่ /exec ทับค่าใน config.js)
   ผลลัพธ์: site/index.html (รวม include ทุกไฟล์) · site/config.js · site/robots.txt · site/.nojekyll
   - แทน scriptlet ของ GAS: include_('x') = เนื้อไฟล์ frontend/x.html · APP_BRAND = null (หน้าเว็บโหลดจาก apiBoot) · data-agency ว่าง
   - ตรวจค่าลับก่อนเขียนไฟล์ (คีย์ Google / GitHub / private key / ลิงก์ Sheet / scriptId) — พบ = หยุด exit 1 ไม่สร้างหน้าเว็บ */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FE = path.join(ROOT, 'frontend');
const argOut = process.argv.indexOf('--out');
const OUT = path.resolve(ROOT, argOut !== -1 && process.argv[argOut + 1] ? process.argv[argOut + 1] : 'site');

function fail(msg) {
  console.error('build-site: ' + msg);
  process.exit(1);
}

// ---------- ที่อยู่ API ----------
function readConfigUrl() {
  const src = fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8');
  const m = src.match(/API_URL\s*:\s*(['"])(.*?)\1/);
  return m ? m[2].trim() : '';
}
const apiUrl = String(process.env.API_URL || '').trim() || readConfigUrl();
// https = Web App ของ GAS · ขึ้นต้น / = ที่อยู่ในเว็บเดียวกัน (ใช้ทดสอบในเครื่อง)
if (apiUrl && !/^https:\/\/[^\s"'<>\\]+$/.test(apiUrl) && !/^\/[^\s"'<>\\]*$/.test(apiUrl)) fail('API_URL ต้องเป็น https://… หรือขึ้นต้นด้วย / : ' + apiUrl);
if (/[?&](key|token|secret|password)=/i.test(apiUrl)) fail('API_URL ห้ามมีค่าลับในพารามิเตอร์');

// ---------- รวมหน้าเว็บ ----------
let html = fs.readFileSync(path.join(FE, 'index.html'), 'utf8');
const used = [];
html = html.replace(/<\?!=\s*include_\('([\w-]+)'\);?\s*\?>/g, (m, name) => {
  const f = path.join(FE, name + '.html');
  if (!fs.existsSync(f)) fail('ไม่พบไฟล์ include: frontend/' + name + '.html');
  used.push(name);
  return fs.readFileSync(f, 'utf8');
});
html = html.replace(/<\?!=\s*brandJson\s*\?>/g, 'null').replace(/<\?=\s*agencyCode\s*\?>/g, '');
if (/<\?!?=/.test(html)) fail('ยังมี scriptlet ของ GAS ที่แปลงไม่ได้: ' + (html.match(/<\?!?=[^>]{0,80}/) || [''])[0]);
if (html.indexOf('<head>') === -1) fail('ไม่พบ <head> ใน frontend/index.html');
html = html.replace('<head>', '<head>\n  <meta name="robots" content="noindex, nofollow">\n  <script src="config.js"></script>');
const configJs = '// สร้างโดย tools/build-site.js — ไม่มีค่าลับ (ค่าลับอยู่ใน GAS Script Properties)\nwindow.APP_CONFIG = ' + JSON.stringify({ API_URL: apiUrl }, null, 2) + ';\n';

// ---------- ตรวจค่าลับ ----------
const SECRET_PATTERNS = [
  [/AIza[0-9A-Za-z_\-]{35}/, 'Google API key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
  [/\bgh[pousr]_[A-Za-z0-9]{36,}\b/, 'GitHub token'],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}/, 'GitHub token'],
  [/\bsk-[A-Za-z0-9_\-]{24,}/, 'API secret key'],
  [/\bxox[abposr]-[A-Za-z0-9-]{10,}/, 'Slack token'],
  [/ya29\.[0-9A-Za-z_\-]{20,}/, 'Google OAuth token'],
  [/docs\.google\.com\/(?:spreadsheets|document)\/d\/[\w-]{25,}/, 'ลิงก์ Google Sheet/Doc'],
  [/(?:GEMINI_API_KEY|GOV_DOC_KEY|AUTH_PEPPER|PEPPER|API_SECRET|DBD_API_KEY|GDX_[A-Z_]*KEY)\s*[:=]\s*['"][^'"\s]{8,}['"]/, 'ค่าลับใน Script Property'],
  [/"scriptId"\s*:/, 'scriptId ของ clasp']
];
function scan(name, text) {
  SECRET_PATTERNS.forEach(([re, label]) => { if (re.test(text)) fail('พบ' + label + ' ใน ' + name + ' — ไม่สร้างหน้าเว็บ'); });
  try {
    const clasp = JSON.parse(fs.readFileSync(path.join(ROOT, '.clasp.json'), 'utf8'));
    if (clasp.scriptId && text.indexOf(clasp.scriptId) !== -1) fail('พบ scriptId ของโปรเจกต์ GAS ใน ' + name);
  } catch (e) { /* ไม่มี .clasp.json (เช่นบน GitHub Actions) */ }
}
scan('index.html', html);
scan('config.js', configJs);

// ---------- เขียนไฟล์ ----------
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.writeFileSync(path.join(OUT, 'config.js'), configJs);
fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log('build-site: ' + path.relative(ROOT, OUT) + '/index.html ' + (Buffer.byteLength(html) / 1024).toFixed(0) + ' KB จาก ' + used.length + ' ไฟล์ · API_URL ' + (apiUrl ? 'ตั้งแล้ว' : 'ยังไม่ตั้ง (หน้าเว็บจะแจ้งให้ตั้ง)'));
