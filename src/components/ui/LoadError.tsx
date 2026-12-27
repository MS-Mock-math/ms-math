import { RotateCcw } from 'lucide-react';

export const LoadError = ({ text, onRetry }: { text: string; onRetry: () => void }) => (
  <div role="alert" className="glass rounded-3xl p-8 text-center">
    <p className="text-ink">{text}</p>
    <button type="button" className="btn-glass mt-4" onClick={onRetry}><RotateCcw size={17} />Qayta yuklash</button>
  </div>
);
