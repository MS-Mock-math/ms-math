import type { HTMLAttributes } from 'react';
import { spotlight } from '@/lib/spotlight';

interface Props extends HTMLAttributes<HTMLDivElement> {
  /** kursor ustiga kelganda biroz ko‘tariladi */
  lift?: boolean;
}

export function GlassCard({ lift, className = '', ...rest }: Props) {
  return <div onPointerMove={spotlight} className={`glass spot rounded-3xl ${lift ? 'lift' : ''} ${className}`} {...rest} />;
}
