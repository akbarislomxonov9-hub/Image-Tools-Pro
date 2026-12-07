# Image Tools Pro

Professional brauzerda ishlaydigan rasm vositalari to'plami.  
Canva uslubidagi to'liq frontend loyiha — hech qanday backend talab qilmaydi.

## Xususiyatlar

- **Rasm Tahrirlash** — aylantirish, oynatish, yorug'lik/kontrast/to'yinganlik, matn qo'shish
- **O'lcham O'zgartirish** — aniq piksel, nisbat saqlash, tezkor presetlar (1080p, Instagram, Stories va boshqalar)
- **Format Konvertatsiya** — PNG, JPG, WebP, PDF
- **QR Kod Generator** — Matn/URL, WiFi, Telefon, Email + rang va o'lcham sozlamalari
- **Stiker Yaratish** — fon rasm, shakllar (to'rtburchak, doira, uchburchak, yulduz), matn, chegara va soya effektlari
- **Matn Tekshirish** — asosiy imlo xatolarini topish va to'g'rilash (o'zbek + umumiy)
- **Filtrlar** — Oq-qora, Sepia, Invert, Blur, Vintage, Sovuq, Issiq va boshqalar
- **Loading animatsiya**, Toast xabarlar, Dark/Light tema
- **To'liq responsive** — mobil, planshet, desktop

## Ishga tushirish

1. `index.html` faylini brauzerda oching  
   yoki oddiy lokal server ishlatishingiz mumkin:

```bash
# Python
python -m http.server 8080

# Node
npx serve .
```

2. Brauzerda `http://localhost:8080` ni oching.

## Texnologiyalar

- HTML5 + CSS3 (Custom Properties, Grid, Flexbox)
- Vanilla JavaScript (ES6+)
- Canvas API (rasm ishlov berish)
- QRCode.js
- jsPDF (PDF eksport)

## Struktura

```
image-tools-pro/
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── app.js
├── assets/
└── README.md
```

## Eslatma

Barcha ishlovlar brauzerda (client-side) bajariladi. Rasmlaringiz hech qayerga yuborilmaydi.

---
Image Tools Pro © 2026
