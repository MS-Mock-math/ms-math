/**
 * Ochiq savol javobini solishtirish. O‘quvchi 3√6/4, 3sqrt(6)/4, 18/11, 9,1, 45°, [-1;3], 0;1/2 kabi yozadi, kalit esa LaTeX da turadi.
 * Ikkalasi ham bitta «kanonik» satrga keltiriladi: son bo‘lsa v (qiymati), aks holda n (oraliq, to‘plam, funksiya).
 */
export interface Canon { v: number | null; n: string }

/** LaTeX -> oddiy yozuv */
function plain(src: string): string {
  let s = src.replace(/\$/g, '').replace(/\\(?:left|right|displaystyle|,|;|!|quad)/g, '').replace(/\\d?t?frac/g, '\\frac');
  const group = (i: number): [string, number] => {
    while (s[i] === ' ') i++;
    if (s[i] !== '{') return s[i] === '\\' ? [s.slice(i).match(/^\\[a-z]+/i)?.[0] ?? s[i]!, i + (s.slice(i).match(/^\\[a-z]+/i)?.[0].length ?? 1)] : [s[i] ?? '', i + 1];
    let d = 0, j = i;
    for (; j < s.length; j++) {
      if (s[j] === '{') d++;
      else if (s[j] === '}' && !--d) break;
    }
    return [s.slice(i + 1, j), j + 1];
  };
  for (let k = s.lastIndexOf('\\frac'); k >= 0; k = s.lastIndexOf('\\frac')) {
    const [a, i] = group(k + 5), [b, j] = group(i);
    s = `${s.slice(0, k)}((${a})/(${b}))${s.slice(j)}`;
  }
  for (let k = s.lastIndexOf('\\sqrt'); k >= 0; k = s.lastIndexOf('\\sqrt')) {
    let i = k + 5, root = '';
    if (s[i] === '[') { const e = s.indexOf(']', i); root = s.slice(i + 1, e); i = e + 1; }
    const [a, j] = group(i);
    s = `${s.slice(0, k)}${root ? `((${a})^(1/(${root})))` : `√(${a})`}${s.slice(j)}`;
  }
  s = s.replace(/log\s*_\s*(\{[^}]*\}|.)/g, (_, b: string) => `log[${b.replace(/[{}]/g, '')}]`);
  s = s.replace(/\\operatorname\{(\w+)\}/g, '$1').replace(/\^\s*\{?\s*\\circ\s*\}?/g, '').replace(/\\(?:cdot|times)/g, '*').replace(/\\pi/g, 'π').replace(/\\infty/g, '∞').replace(/\\(?:in|cup)(?![a-z])/g, m => (m === '\\in' ? '∈' : '∪'));
  return s.replace(/\\([a-z]+)/gi, '$1').replace(/\\[{}]/g, '').replace(/[{]/g, '(').replace(/[}]/g, ')');
}

const FN: Record<string, (x: number) => number> = {
  sin: Math.sin, cos: Math.cos, tg: Math.tan, tan: Math.tan, ctg: x => 1 / Math.tan(x), cot: x => 1 / Math.tan(x),
  arcsin: Math.asin, arccos: Math.acos, arctg: Math.atan, arctan: Math.atan, arcctg: x => Math.PI / 2 - Math.atan(x),
  ln: Math.log, lg: Math.log10, sqrt: Math.sqrt, '√': Math.sqrt,
};

/** Ifodani hisoblaydi; tushunarsiz bo‘lsa null */
function evaluate(src: string, x?: number): number | null {
  const t = src.match(/\d+(?:\.\d+)?|log\[[^\]]*\]|arcctg|arcsin|arccos|arctg|arctan|sqrt|sin|cos|ctg|cot|tan|tg|ln|lg|pi|[πe√x+\-*/^()|]|\S/g) ?? [];
  let i = 0;
  const fail = (): never => { throw new Error('ifoda'); };
  const isFn = (k?: string) => !!k && (k in FN || k.startsWith('log['));
  const starts = (k?: string) => !!k && (/^\d/.test(k) || ['π', 'pi', 'e', '(', 'x'].includes(k) || isFn(k));
  const sum = (): number => {
    let v = product();
    while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + product() : v - product();
    return v;
  };
  const product = (): number => {
    let v = unary();
    for (;;) {
      if (t[i] === '*') { i++; v *= unary(); }
      else if (t[i] === '/') { i++; v /= unary(); }
      else if (starts(t[i])) v *= power();
      else return v;
    }
  };
  const unary = (): number => (t[i] === '-' ? (i++, -unary()) : t[i] === '+' ? (i++, unary()) : power());
  const power = (): number => {
    const b = atom();
    return t[i] === '^' ? (i++, b ** unary()) : b;
  };
  const atom = (): number => {
    const k = t[i++];
    if (!k) return fail();
    if (/^\d/.test(k)) return Number(k);
    if (k === 'π' || k === 'pi') return Math.PI;
    if (k === 'e') return Math.E;
    if (k === 'x') return x ?? fail();
    if (k === '(') { const v = sum(); if (t[i++] !== ')') fail(); return v; }
    if (isFn(k)) {
      // qavssiz argument: √6 va ln2/2 da faqat bitta son, tg π/7 va arctg 4/3 da butun kasr
      const f = k.startsWith('log[') ? (b => (v: number) => Math.log(v) / Math.log(b))(evaluate(k.slice(4, -1)) ?? fail()) : FN[k]!;
      if (t[i] === '(' || /^(?:√|sqrt|ln|lg|log)/.test(k)) return f(atom());
      let v = unary();
      while (/^\d/.test(t[i] ?? '') || t[i] === 'π' || t[i] === 'pi' || t[i] === '/' || t[i] === '*' || t[i] === 'x') v = t[i] === '/' ? (i++, v / unary()) : t[i] === '*' ? (i++, v * unary()) : v * power();
      return f(v);
    }
    return fail();
  };
  try {
    const v = sum();
    return i === t.length && Number.isFinite(v) ? v : null;
  } catch { return null; }
}

const num = (v: number) => (Math.abs(v) < 5e-7 ? 0 : v).toFixed(5);

/** Butun ifodani o‘ragan qavsni olib tashlaydi: (0; 1/2) yoki {0; 1/2} -> 0; 1/2 */
function unwrap(s: string): string {
  if (!/^[({[]/.test(s) || !/[)}\]]$/.test(s)) return s;
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    if ('({['.includes(s[i]!)) d++;
    else if (')}]'.includes(s[i]!) && !--d && i < s.length - 1) return s;
  }
  return s.slice(1, -1);
}

export function canon(raw: string): Canon {
  let s = plain(raw).toLowerCase().replace(/[−–—]/g, '-').replace(/[×·•⋅]/g, '*').replace(/÷/g, '/').replace(/[°%]/g, '').replace(/gradus/g, '').replace(/²/g, '^2').replace(/³/g, '^3')
    .replace(/½/g, '(1/2)').replace(/cheksiz(?:lik)?|inf(?:inity)?|oo/g, '∞').replace(/log_?\s*(\d+(?:\.\d+)?)\s*\(/g, 'log[$1](').replace(/\s+/g, ' ').trim();
  s = s.replace(/(\d)\s*,\s*(?=\d)/g, '$1.').replace(/^(?:y|x|k|a|n|s|v|t|m|f\(x\))\s*[=∈]\s*/, '');
  if (!s) return { v: null, n: '' };
  const one = (p: string): string => {
    const q = p.trim().replace(/^\+/, '');
    if (q === '∞' || q === '-∞') return q;
    const v = evaluate(q.replace(/:/g, '/'));
    return v === null ? q.replace(/\s/g, '') : num(v);
  };
  if (s.includes(';')) {
    const parts = s.split('∪').map(p => {
      const m = p.trim().match(/^([[(])([^;]*);([^;]*)([\])])$/);
      if (m) return `${m[1]}${one(m[2]!)};${one(m[3]!)}${m[4]}`;
      return `{${unwrap(p.trim()).split(';').map(one).sort().join(';')}}`;
    });
    return { v: null, n: parts.join('∪') };
  }
  const v = evaluate(s.replace(/:/g, '/'));
  if (v !== null) return { v, n: num(v) };
  const f = [1.3, 2.7, 0.4].map(x => evaluate(s, x));
  if (f.every(y => y !== null)) return { v: null, n: `f:${f.map(y => num(y!)).join(',')}` };
  return { v: null, n: s.replace(/\s/g, '') };
}

/** Yozilgan javobni formula ko‘rinishida ko‘rsatish uchun LaTeX; tushunarsiz bo‘lsa null */
export function preview(raw: string): string | null {
  if (!raw.trim()) return null;
  const c = canon(raw);
  if (c.v === null && !/^[[({f]/.test(c.n)) return null;
  let s = raw.replace(/\s+/g, ' ').replace(/−/g, '-');
  const wrap = (x: string) => (/^\(.*\)$/.test(x) && !/\).*\(/.test(x) ? x.slice(1, -1) : x);
  const root = (x: string): string => x.replace(/√\s*(\((?:[^()]|\([^()]*\))*\)|\d+(?:[.,]\d+)?|[a-zπ])/g, (_, a: string) => `\\sqrt{${root(wrap(a))}}`);
  s = root(s.replace(/sqrt/gi, '√'));
  // eng oddiy kasr: ko‘paytmalar / ko‘paytmalar, boshqasi / belgisi bilan qoladi
  const T = String.raw`(?:\((?:[^()]|\([^()]*\))*\)|\\sqrt\{[^{}]*\}|\d+(?:[.,]\d+)?|π|pi|x)`;
  s = s.replace(new RegExp(`(${T}(?:\\s?${T})*)\\s?/\\s?(${T})`, 'g'), (_, a: string, b: string) => `\\frac{${wrap(a.trim())}}{${wrap(b)}}`);
  return s.replace(/π|pi/g, '\\pi ').replace(/∞/g, '\\infty ').replace(/°/g, '^\\circ ').replace(/%/g, '\\%').replace(/\*/g, '\\cdot ').replace(/(\d),(?=\d)/g, '$1{,}').replace(/\b(arcctg|arctg|arcsin|arccos|ctg|tg|ln|lg|sin|cos)\b/g, '\\operatorname{$1}').replace(/∪/g, '\\cup ');
}
