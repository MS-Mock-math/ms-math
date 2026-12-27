import type { ReactNode } from 'react';

export function SectionTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 max-w-2xl">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      {children && <p className="mt-3 text-[17px] leading-relaxed text-body">{children}</p>}
    </div>
  );
}
