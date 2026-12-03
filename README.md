# ECD4 Case Management — หน้าเว็บ (GitHub Pages)

repo นี้มี **เฉพาะหน้าเว็บ** ของระบบ ตรรกะและข้อมูลทั้งหมดอยู่ที่ Google Apps Script ซึ่งทำหน้าที่เป็น JSON API

- `frontend/*.html` คือซอร์สหน้าเว็บ ชุดเดียวกับที่ GAS ใช้ (หน้าเว็บบน GAS ยังเปิดได้เป็นทางสำรอง)
- `tools/build-site.js` รวมไฟล์เป็น `site/index.html` แล้วตรวจค่าลับก่อน build (ถ้าพบจะหยุด)
- `config.js` เก็บ `API_URL` (ที่อยู่ Web App `/exec`) ไว้จุดเดียว หรือจะตั้งเป็น Repository variable `API_URL` ก็ได้
- `.github/workflows/pages.yml` จะ build และ deploy ขึ้น GitHub Pages ทุกครั้งที่ push ที่ `main`

หน้าเว็บเรียก API ด้วย `fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn, args }), redirect: 'follow' })`

**ห้ามนำ API Key, Password, Secret Token, ข้อมูลคดีจริง หรือเอกสารต้นฉบับที่มีข้อมูลส่วนบุคคลขึ้น repo นี้เด็ดขาด** ค่าลับทั้งหมดเก็บใน GAS Script Properties และ `.gitignore` ตั้งแบบห้ามทั้งหมดก่อน แล้วอนุญาตทีละรายการ

ทดสอบในเครื่องได้ด้วยคำสั่ง `node tools/build-site.js --out site`
