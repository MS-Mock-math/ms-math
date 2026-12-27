import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import 'katex/dist/katex.min.css';
import './index.css';
import { App } from './App';
import { ToastProvider } from './components/ui/Toast';
import { AppStoreProvider } from './store/AppStore';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <AppStoreProvider>
        <App />
      </AppStoreProvider>
    </ToastProvider>
  </StrictMode>,
);
