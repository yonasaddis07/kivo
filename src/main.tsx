import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './context/ThemeContext';
import { StorageGate } from './components/StorageGate';
import './index.css';
import './reference-theme.css';

class AppErrorBoundary extends React.Component<React.PropsWithChildren, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error('Lomi could not display this page:', error);
  }

  render() {
    if (this.state.failed) {
      return (
        <main style={{ padding: '3rem', maxWidth: '36rem', margin: 'auto' }} role="alert">
          <h1>Lomi couldn’t open this page</h1>
          <p>Please reload the app. If it still won’t open, check that the Lomi server is running.</p>
          <button onClick={() => window.location.reload()}>Reload Lomi</button>
        </main>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppErrorBoundary>
    <ThemeProvider>
      <StorageGate><App /></StorageGate>
    </ThemeProvider>
    </AppErrorBoundary>
  </React.StrictMode>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`/sw.js?build=${import.meta.env.VITE_BUILD_ID}`).then((registration) => registration.update()).catch((error) => console.warn('Offline setup failed:', error));
  });
}
