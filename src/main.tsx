import React from 'react';
import ReactDOM from 'react-dom/client';
import { PostHogProvider } from '@posthog/react';
import { App } from './app/App';
import { initializeStore } from './store/app-store';
import './index.css';

// Register all tool and skill definitions on app load
import '@/tools/definitions';
import '@/skills/definitions';

const posthogOptions = {
  api_host: import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
  defaults: '2026-01-30',
} as const;

initializeStore().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <PostHogProvider apiKey={import.meta.env.VITE_PUBLIC_POSTHOG_KEY} options={posthogOptions}>
        <App />
      </PostHogProvider>
    </React.StrictMode>,
  );
});
