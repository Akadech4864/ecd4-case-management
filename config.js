// ที่อยู่ API ของหน้าเว็บบน GitHub Pages — จุดเดียวที่ต้องตั้ง (Web App /exec ของ Google Apps Script)
// ห้ามใส่ API Key / รหัสผ่าน / Secret Token ใด ๆ ในไฟล์นี้: ไฟล์นี้เปิดเผยต่อสาธารณะ ค่าลับทั้งหมดอยู่ใน GAS Script Properties
// เว้นว่างไว้ได้: GitHub Actions ใส่ค่าจาก Repository variable "API_URL" ให้ตอน build (tools/build-site.js)
window.APP_CONFIG = {
  API_URL: ''
};
