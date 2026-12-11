import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import { Provider as TooltipProvider } from '@radix-ui/react-tooltip';
import { StrictMode } from 'react';
import { BrowserRouter } from 'react-router';
import { createRoot } from 'react-dom/client';
import { QueryProvider } from './app/QueryProvider.tsx';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryProvider>
      <BrowserRouter>
        <TooltipProvider delayDuration={300} skipDelayDuration={150}>
          <App />
        </TooltipProvider>
      </BrowserRouter>
    </QueryProvider>
  </StrictMode>,
);
