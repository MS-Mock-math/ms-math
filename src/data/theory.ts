export interface TheoryCard {
  slug: string;
  title: string;
  lead: string;
  formulas: { label: string; tex: string }[];
  attention: string;
  mistake: { wrong: string; right: string; why: string };
}

export const THEORY: TheoryCard[] = [
  {
    slug: 'foizlar',
    title: 'Kasr va foizlar',
    lead: 'Foiz ham kasr: $p\\%=\\frac{p}{100}$. Shuning uchun har qanday foiz masalasi ko‘paytirishga keladi.',
    formulas: [
      { label: 'Qo‘shish', tex: '\\frac{a}{b}+\\frac{c}{d}=\\frac{ad+bc}{bd}' },
      { label: 'Bo‘lish', tex: '\\frac{a}{b}:\\frac{c}{d}=\\frac{a}{b}\\cdot\\frac{d}{c}' },
      { label: '$p\\%$ ga oshirish', tex: 'a\\left(1+\\frac{p}{100}\\right)' },
      { label: 'EKUB va EKUK', tex: '\\text{EKUB}(a;b)\\cdot\\text{EKUK}(a;b)=ab' },
    ],
    attention: '$10\\%$ ga oshirib, keyin $10\\%$ ga tushirsangiz, eski narx qaytmaydi: $1{,}1\\cdot0{,}9=0{,}99$.',
    mistake: { wrong: '\\frac12+\\frac13=\\frac25', right: '\\frac12+\\frac13=\\frac56', why: 'Suratlar va maxrajlar alohida qo‘shilmaydi.' },
  },
  {
    slug: 'kvadrat-tenglamalar',
    title: 'Kvadrat tenglama',
    lead: '$ax^2+bx+c=0$ da ildizlar sonini diskriminant hal qiladi.',
    formulas: [
      { label: 'Diskriminant', tex: 'D=b^2-4ac' },
      { label: 'Ildizlar', tex: 'x_{1,2}=\\frac{-b\\pm\\sqrt{D}}{2a}' },
      { label: 'Viyet teoremasi', tex: 'x_1+x_2=-\\frac{b}{a},\\quad x_1x_2=\\frac{c}{a}' },
      { label: 'Kvadratlar yig‘indisi', tex: 'x_1^2+x_2^2=(x_1+x_2)^2-2x_1x_2' },
    ],
    attention: '$D>0$ bo‘lsa ikkita, $D=0$ bo‘lsa bitta ildiz bor. $D<0$ bo‘lsa, haqiqiy ildiz yo‘q.',
    mistake: { wrong: 'x^2=9\\Rightarrow x=3', right: 'x^2=9\\Rightarrow x=\\pm3', why: 'Manfiy ildiz ham tenglamani qanoatlantiradi.' },
  },
  {
    slug: 'kvadratik-funksiya',
    title: 'Chiziqli va kvadratik funksiya',
    lead: 'Grafik uchta savolga javob beradi: qayerda kesadi, qayerda buriladi, qayoqqa ketadi.',
    formulas: [
      { label: 'Burchak koeffitsiyenti', tex: 'k=\\frac{y_2-y_1}{x_2-x_1}' },
      { label: 'Parabola uchi', tex: 'x_0=-\\frac{b}{2a},\\quad y_0=f(x_0)' },
      { label: 'Uch orqali yozish', tex: 'y=a(x-x_0)^2+y_0' },
      { label: 'Ildizning sohasi', tex: '\\sqrt{f(x)}:\\ f(x)\\ge0' },
    ],
    attention: 'Kesmadagi eng katta va eng kichik qiymatni topishda uchlarni ham, parabola uchini ham tekshiring.',
    mistake: { wrong: 'y=(x-3)^2:\\ x_0=-3', right: 'y=(x-3)^2:\\ x_0=3', why: 'Qavs ichida ishora teskari: qavs $x=3$ da nolga aylanadi.' },
  },
  {
    slug: 'uchburchaklar-va-pifagor',
    title: 'Uchburchaklar',
    lead: 'To‘g‘ri burchak bo‘lsa, Pifagor teoremasini qo‘llang. Bo‘lmasa, balandlik tushirib, uni o‘zingiz hosil qiling.',
    formulas: [
      { label: 'Pifagor teoremasi', tex: 'a^2+b^2=c^2' },
      { label: 'Yuza', tex: 'S=\\frac12ah=\\frac12ab\\sin\\gamma' },
      { label: 'Geron formulasi', tex: 'S=\\sqrt{p(p-a)(p-b)(p-c)}' },
      { label: 'Kosinuslar teoremasi', tex: 'c^2=a^2+b^2-2ab\\cos\\gamma' },
    ],
    attention: '$3{-}4{-}5$, $5{-}12{-}13$, $8{-}15{-}17$ uchliklari va ularning karralilari hisobni qisqartiradi.',
    mistake: { wrong: '\\frac{S_1}{S_2}=k', right: '\\frac{S_1}{S_2}=k^2', why: 'O‘xshash uchburchaklarda tomonlar $k$ marta, yuzlar $k^2$ marta farq qiladi.' },
  },
  {
    slug: 'logarifm',
    title: 'Logarifm',
    lead: '$\\log_a b$ bitta savolga javob beradi: $a$ ni qaysi darajaga ko‘tarsak, $b$ chiqadi?',
    formulas: [
      { label: 'Ta’rif', tex: '\\log_a b=c\\iff a^c=b' },
      { label: 'Ko‘paytma va bo‘linma', tex: '\\log_a bc=\\log_a b+\\log_a c,\\quad\\log_a\\tfrac bc=\\log_a b-\\log_a c' },
      { label: 'Daraja', tex: '\\log_{a^m}b^n=\\frac nm\\log_a b' },
      { label: 'Asosiy ayniyat', tex: 'a^{\\log_a b}=b' },
    ],
    attention: 'Logarifm ostidagi ifoda doim musbat: $b>0$. Tenglamani yechib bo‘lgach, har bir ildizni tekshiring.',
    mistake: { wrong: '\\log_2(4+8)=2+3', right: '\\log_2(4\\cdot8)=2+3', why: 'Yig‘indining logarifmi uchun formula yo‘q.' },
  },
  {
    slug: 'kvadrat-ildiz',
    title: 'Ildiz va daraja',
    lead: 'Ildiz ham daraja, faqat ko‘rsatkichi kasr. Bitta qoida ikkalasiga ham ishlaydi.',
    formulas: [
      { label: 'Ko‘paytirish va bo‘lish', tex: 'a^m\\cdot a^n=a^{m+n},\\quad\\frac{a^m}{a^n}=a^{m-n}' },
      { label: 'Manfiy daraja', tex: 'a^{-n}=\\frac1{a^n}' },
      { label: 'Kasr daraja', tex: 'a^{\\frac mn}=\\sqrt[n]{a^m}' },
      { label: 'Qo‘shma ifoda', tex: '(\\sqrt a-\\sqrt b)(\\sqrt a+\\sqrt b)=a-b' },
    ],
    attention: '$\\sqrt{a^2}=|a|$. Masalan, $\\sqrt{(1-\\sqrt2)^2}=\\sqrt2-1$.',
    mistake: { wrong: '\\sqrt{9+16}=3+4', right: '\\sqrt{9+16}=5', why: 'Ildiz yig‘indiga bo‘linib kirmaydi, faqat ko‘paytmaga.' },
  },
  {
    slug: 'aylana-va-doira',
    title: 'Aylana va doira',
    lead: 'Burchak aylananing qanday qismi bo‘lsa, yoy va sektor ham shu qism.',
    formulas: [
      { label: 'Uzunlik va yuza', tex: 'C=2\\pi R,\\quad S=\\pi R^2' },
      { label: 'Yoy va sektor', tex: 'l=2\\pi R\\cdot\\frac{\\alpha}{360^\\circ},\\quad S=\\pi R^2\\cdot\\frac{\\alpha}{360^\\circ}' },
      { label: 'Kesishuvchi vatarlar', tex: 'AM\\cdot MB=CM\\cdot MD' },
      { label: 'Urinma va kesuvchi', tex: 'MT^2=MA\\cdot MB' },
    ],
    attention: 'Diametrga tiralgan ichki chizilgan burchak doim $90^\\circ$.',
    mistake: { wrong: 'S_{\\text{halqa}}=\\pi(R-r)^2', right: 'S_{\\text{halqa}}=\\pi(R^2-r^2)', why: 'Avval yuzlar topiladi, keyin ayiriladi.' },
  },
];
