import { memo, useMemo } from 'react';
import katex from 'katex';

const cache = new Map<string, string>();

function render(tex: string, display: boolean) {
  const key = (display ? 'd' : 'i') + tex;
  let html = cache.get(key);
  if (html === undefined) {
    // \displaystyle: kasrlar telefonda ham yirik chiqadi, darajadagi kasr esa kichikligicha qoladi
    html = katex.renderToString(`\\displaystyle ${tex}`, { displayMode: display, throwOnError: false, errorColor: '#F43F5E', output: 'htmlAndMathml' });
    cache.set(key, html);
  }
  return html;
}

/** Oddiy matn ichidagi $...$ bo‘laklarini formulaga aylantiradi. Uzun formula tor ekranda = belgisidan keyin bo‘linadi. */
export const MathText = memo(function MathText({ children, className }: { children: string; className?: string }) {
  const parts = useMemo(() => children.split(/\$([^$]+)\$/), [children]);
  return (
    <span className={className}>
      {parts.map((p, i) => (i % 2 ? <span key={i} className={p.length > 26 ? undefined : 'whitespace-nowrap'} dangerouslySetInnerHTML={{ __html: render(p, false) }} /> : p))}
    </span>
  );
});

export const Formula = memo(function Formula({ tex, className = '', display = false }: { tex: string; className?: string; display?: boolean }) {
  return <div className={`math-block ${className}`} dangerouslySetInnerHTML={{ __html: render(tex, display) }} />;
});
