# Galaxy 3D — Interaktiv Quyosh Tizimi

**Galaxy 3D** — Three.js, React, TypeScript, Vite va Tailwind CSS yordamida yaratilgan interaktiv 3D Quyosh tizimi va koinot ensiklopediyasi.

## Asosiy imkoniyatlar

- **Interaktiv 3D Quyosh tizimi:** Quyosh va barcha 8 ta sayyora (Merkuriy, Venera, Yer, Mars, Yupiter, Saturn, Uran, Neptun), yo‘ldoshlar, Saturn va Uran halqalari hamda asteroid kamari.
- **Kamera boshqaruvi:** Sichqoncha yoki sensorli ekran orqali aylantirish, zoom in/out, sayyorani bosganda kamera bilan silliq yaqinlashish va harakat davomida kuzatib borish.
- **Boshqaruv paneli:** Animatsiyani to‘xtatish/davom ettirish, tezlikni boshqarish (`0.1×`–`5.0×`), to‘liq ekran rejimi, yoritish va sahna effektlari (orbitalar, yulduzlar, tumanliklar, grafika sifati).
- **Qidiruv va Ensiklopediya:** Sayyoralarni nomi va turi bo‘yicha qidirish, tezkor ma’lumot paneli hamda har bir sayyora uchun alohida batafsil ilmiy ensiklopediya sahifasi.
- **Optimizatsiya:** Protsedural Canvas teksturalari (tashqi fayl bog‘liqligisiz), mobil qurilmalarga moslashuv, FPS pasayganda zarrachalar zichligini avtomatik kamaytirish va WebGL ishlamasa 2D zaxira ko‘rinishi.

## O‘rnatish va ishga tushirish

```bash
# 1. Bog‘liqliklarni o‘rnatish
npm install

# 2. Ishlab chiqish serverini ishga tushirish
npm run dev
```

## Build va statik hosting (GitHub Pages)

Loyiha `vite.config.ts` da `base: './'` bilan sozlangan, shuning uchun istalgan statik hostingda (jumladan GitHub Pages subpath manzilida) qo‘shimcha o‘zgartirishsiz ishlaydi.

```bash
# Production build yaratish (dist/ papkasiga)
npm run build

# Build natijasini lokal tekshirish
npm run preview
```

### GitHub Pages ga joylashtirish (Deploy)

1. `npm run build` buyrug‘ini bajaring.
2. Hosil bo‘lgan `dist/` papkasi ichidagi fayllarni `gh-pages` branchiga yuklang (masalan, `npx gh-pages -d dist` yoki GitHub Actions orqali `actions/upload-pages-artifact` yordamida `dist` papkasini nashr qiling).
