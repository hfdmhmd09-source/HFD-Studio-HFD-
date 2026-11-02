import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { installKeyFetch } from './services/userKeys';
import { installIdbSafe } from './services/idbSafe';
import { KeysModal } from './components/KeysModal';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

try { installKeyFetch(); } catch {}
try { installIdbSafe(); } catch {}
const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary scope="Root">
      <App />
      <KeysModal />
    </ErrorBoundary>
  </React.StrictMode>
);
