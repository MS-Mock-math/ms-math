# MS Math

Matematika kitobining test sayti: React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, KaTeX, Supabase.

## Ishga tushirish

Node.js 20.19 yoki undan yangi versiya kerak.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 22 mingta savol, formulalar, ball hisobi, fayl yuklash
npm run build    # tayyor sayt dist/ papkasida
```

`.env` bo‘lmasa, sayt **mahalliy rejimda** ishlaydi: savollar ichki bazadan, natija va admin o‘zgarishlari shu brauzerda.

## Supabase ni ulash

1. [supabase.com](https://supabase.com) da loyiha oching.
2. **SQL Editor** da `supabase/migrations/0001_schema.sql` ni to‘liq qo‘yib **Run** bosing, keyin `0002_topics.sql` `0003_mock.sql`, `0004_study.sql`, `0005_rash.sql`, `0006_care.sql` va `0007_fair.sql` ni (tartib bilan).
3. **Project Settings > API** dan `Project URL` va `anon public` kalitini oling. `.env.example` dan `.env` nusxa olib, shu ikkisini yozing. `service_role` kalitini saytga hech qachon yozmang.
4. **Authentication > URL Configuration**: `Site URL` va `Redirect URLs` ga sayt manzilini yozing (email tasdiqlash va parolni tiklash havolalari shu yerga qaytadi).
5. Saytda oddiy o‘quvchi bo‘lib ro‘yxatdan o‘ting, keyin SQL Editor da o‘zingizni admin qiling:

   ```sql
   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'sizning@email.uz');
   ```

6. Sahifani yangilang, menyuda **Admin Panel** chiqadi. Savollar zaxira nusxadan tiklanadi (`supabase/tiklash.mjs`) yoki **Ommaviy yuklash** orqali fayldan qo‘shiladi.

**Email haqida.** Supabase ning tayyor pochtasi faqat loyiha jamoasi a’zolariga xat yuboradi. O‘quvchilar uchun ikki yo‘l bor: o‘z SMTP xizmatingizni ulash (tasdiqlash ham, parolni tiklash ham ishlaydi) yoki **Authentication > Sign In / Providers** da `Confirm email` ni o‘chirish (ro‘yxatdan o‘tish xatsiz ishlaydi, parolni tiklash esa SMTP siz ishlamaydi).

**Bepul tarif.** Loyiha bir hafta deyarli ishlatilmasa, Supabase uni to‘xtatadi. `.github/workflows/uygoq.yml` har kuni bazaga bitta so‘rov yuboradi.

## Internetga joylash

**GitHub Pages (tayyor).** Repozitoriyda **Settings > Pages > Source: GitHub Actions** ni tanlang. `main` ga har yozilganda `.github/workflows/sayt.yml` saytni o‘zi tekshirib, joylaydi. Manzil va papka avtomatik olinadi, o‘z domeningizni ulasangiz ham.

Vercel yoki Netlify: build buyrug‘i `npm run build`, papka `dist`. `/mavzu/...` va `/admin` havolalari uchun sozlama `vercel.json` va `public/_redirects` da tayyor.

Supabase manzili va ochiq (publishable) kaliti `.github/workflows/sayt.yml` da. Bu kalit brauzerda ko‘rinishi uchun mo‘ljallangan, ma’lumotni RLS himoya qiladi. `npm run dev` esa bazasiz, mahalliy rejimda ishlaydi.

QR-kodlar `VITE_SITE_URL` dan yasaladi. **Kitobni bosmaga berishdan oldin manzil doimiy ekaniga ishonch hosil qiling.** Mavzu manzili (slug) ham bosilgach o‘zgarmasin.

## Mock imtihon

Variantlar **Admin Panel > Mock** dan `.json` fayl bilan yuklanadi. Kalitlar `mock_keys` jadvalida, uni faqat admin o‘qiydi; javoblarni `mock_submit` funksiyasi serverda tekshiradi va kalitni ish topshirilgach qaytaradi. **Kalitli faylni ochiq repozitoriyga qo‘ymang.** Admin kalitni tuzatsa, eski natijalar o‘zi qayta hisoblanadi.

Fayl shakli: `{"variants":[{"title":"4-dekabr 2022","held_on":"2022-12-04","blocks":[{"slot":1,"kind":"mcq","topic":"…","content":{"q":"…","o":["…","…","…","…"]},"key":{"1":"B"}}]}]}`. `slot` 1–32 `mcq`, 33 `match` (33–35, `items` va 6 ta `o`), 36–45 `open` (`items` a va b, kalit `36a`, `36b`).

`slug` (ixtiyoriy) savolni kitob mavzusiga bog‘laydi. Berilmasa, server topshiriq raqamiga qarab eng yaqin mavzuni yozadi.

## Ko‘rinish

- Bosh sahifa (`src/features/home`): mehmonga tanishtiruv va 5 savollik tezkor sinov (`src/data/quick.json`), kirgan o‘quvchiga hozirgi asosiy ish. Navbat: jonli mock, tugallanmagan mock, vazifa, takrorlash, oxirgi mavzu.
- Kitob xaritasi holati `src/lib/progress.ts` da: oxirgi ikki test 70% dan yuqori bo‘lsa yashil, past bo‘lsa sariq; mockda yiqilgan mavzu ham sariq.
- Tungi va yorug‘ rejim ranglari `src/index.css` boshidagi o‘zgaruvchilarda. Yangi rang qo‘shsangiz, ikkala rejimga ham yozing.

## Mashg‘ulotlar (0004_study.sql)

- **Zaif mavzular** (`#tahlil`): oxirgi 20 ta mock natijasi kitob mavzulari kesimida, `weak_topics()`.
- **Xatolar daftari** (`#xatolar`): test va mockdagi xato javoblar `mistakes` jadvaliga o‘zi tushadi. 2, 5 va 14 kundan keyin so‘raladi, uchinchi to‘g‘ri javobda daftardan chiqadi.
- **Guruhlar va vazifalar** (`#vazifalar`, admin: **Guruhlar**): o‘quvchi 6 belgili kod yoki `#guruh-kod` havolasi bilan qo‘shiladi. Topshirilgan vaqtni server yozadi, eng yaxshi natija saqlanadi.
- **Jonli mock** (`#jonli`, admin: **Jonli mock**): vaqt server soati bilan yuradi, javoblar har 12 soniyada saqlanadi. Mock ketayotganda uning savollari oddiy mock, tahlil va daftar orqali ham tekshirilmaydi, shuning uchun kalit chiqib ketmaydi.

**Rash hisobi** (`rash_fit`, `live_finalize`). Har bir javob alohida element (55 ta). Hamma yechgan yoki hech kim yecholmagan savol qiyinlikni baholashga kirmaydi. Savol qiyinligi marginal maksimal o‘xshashlik (EM), qobiliyat θ Warm bahosi bilan topiladi. Keyin rasmiy mezon bo‘yicha `T = 50 + 10(θ − μ)/σ`, 0–75 oralig‘ida, 0,1 gacha yaxlitlanadi. Darajalar: 70 A+, 65 A, 60 B+, 55 B, 50 C+, 46 C. μ va σ shu mock qatnashchilaridan olinadi, kamida 5 kishi kerak. 0 ball olganlar qiyinlik, μ va σ hisobiga kirmaydi, σ ning pastki chegarasi 0,45. Daraja uchun T dan tashqari eng kam xom ball ham kerak: tavakkal o‘rtachasi + 2 standart og‘ish, to‘liq variantda 14. Algebra (37 javob) va geometriya (18 javob: 24–30, 33–35, 41–44) ballari shu shkalada alohida chiqadi. Admin kalitni tuzatsa, reyting qayta hisoblanadi.

## Huquqlar qisqacha

| Kim | Nima qila oladi |
| --- | --- |
| Mehmon | e’lon qilingan mavzu va savollarni o‘qiydi, reytingni ko‘radi |
| O‘quvchi | o‘z ismi va yoshini tahrirlaydi, natija qo‘shadi, faqat o‘z natijalarini ko‘radi |
| Admin | mavzu va savollarni boshqaradi, hamma o‘quvchi va natijani ko‘radi |

- Ball, aniqlik va seriyani brauzer yozmaydi: `quiz_attempts` ga to‘g‘ri yechilgan savollar ro‘yxati tushadi, qolganini baza hisoblaydi.
- `profiles` jadvali yopiq. Reyting `leaderboard` ko‘rinishidan olinadi, unda yosh va email yo‘q.
- Savollar hammaga ochiq bo‘lgani uchun to‘g‘ri javobni texnik bilimi bor odam ko‘ra oladi. Mukofotli musobaqa uchun javoblarni serverda tekshiradigan alohida rejim kerak bo‘ladi.

Shartdagi jadvallarga qo‘shilgan ustunlar: `topics.section`, `topics.formula_latex`, `questions.figure`, `questions.source`, `quiz_attempts.correct_ids`, `quiz_attempts.client_id`, `profiles.last_active_at`.

`supabase/tests.mjs` huquqlarni 43 ta holatda tekshiradi. Uni faqat alohida sinov loyihasida ishga tushiring.

## Tuzilishi

| Joy | Nima bor |
| --- | --- |
| `src/features` | o‘quvchi ekranlari: katalog, test, natija, reyting, nazariya, kirish |
| `src/features/study`, `src/features/live` | zaif mavzular, xatolar daftari, vazifalar; jonli mock |
| `src/features/mock` | Milliy sertifikat mock imtihoni: variantlar, 150 daqiqalik imtihon, natija |
| `src/admin` | Admin Panel: mavzular, savol muharriri, ommaviy yuklash, o‘quvchilar |
| `src/services` | `core.ts` umumiy shartnoma, `supabase.ts` va `local.ts` ikki amaliy ko‘rinishi |
| `src/data` | `topics.json` (mavzular), nazariya va videolar ro‘yxati. Savollar bazasi bu yerda yo‘q |
| `src/lib/importer.ts` | JSON va CSV tekshiruvi |

Video qo‘shish: `src/data/videos.ts` da dars yozuviga `video: { provider: 'youtube', id: '...', minutes: 12 }` qo‘shing.

## Zaxira nusxa, xabarlar, maxfiylik (0006_care.sql)

- **Zaxira nusxa.** Admin Panel > Zaxira nusxa. Hamma jadval bitta `.json.gz` faylga yoziladi (parollarsiz). Tiklash: `SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node supabase/tiklash.mjs fayl.json.gz`. O‘chib ketgan hisoblar o‘sha id bilan qayta ochiladi, o‘quvchi «Parolni unutdingizmi?» orqali yangi parol qo‘yadi. Fayl ochiq repoga qo‘yilmaydi: unda emaillar va mock kalitlari bor.
- **«Xato bor».** `report_question` (mehmon ham yubora oladi, izohi saqlanmaydi; o‘quvchi kuniga 30 ta). Admin Panel > Xabarlar: savol yoki kalit saqlansa, xabar yopiladi.
- **Maxfiylik.** `#maxfiylik` sahifasi (`features/Privacy.tsx`): saqlanadigan ma’lumot o‘zgarsa, matn ham yangilanadi. `delete_me` hisobni va unga bog‘langan hamma yozuvni o‘chiradi; admin hisobi o‘chirilmaydi.

## Halol natija (0007_fair.sql)

- **Test serverda.** `quiz_start` savollarni javobsiz beradi, `quiz_answer` birinchi javobni qabul qiladi va vaqtni tekshiradi, `quiz_finish` natijani yozadi. `questions` jadvalini faqat admin o‘qiydi, `quiz_attempts` ga brauzer yozolmaydi. Mehmon natijasi `quiz_claim` bilan hisobga ko‘chadi.
- **XP.** Faqat taymerli testda, har savol uchun bir marta (`quiz_attempts.xp_ids`). Erkin rejim tarix, xatolar daftari va seriyaga hisoblanadi.
- **Vazifa.** Birinchi topshirilgan natija hisoblanadi, eng yaxshisi yonida turadi. `seen`: mock varianti vazifadan oldin ham yechilgan.
- **Jonli mock.** Savollar tartibi (`live_open`) va test variantlari (`optionOrder`) har o‘quvchida boshqa. `live_away` sahifadan chiqishni yozadi, `live_pairs` xatolari tasodifdan ancha ko‘p mos kelgan juftliklarni adminga ko‘rsatadi (isbot emas).
- **Savollar bazasi maxfiy.** Kitob savollari javobi bilan faqat Supabase bazasida va o‘qituvchidagi zaxira faylda turadi. `src/data/bank` papkasini, mock kalitlarini va zaxira nusxani bu repoga qo‘ymang. Muhim baho uchun yashirin variantli jonli mock ishlatiladi.
