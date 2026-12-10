import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './lib/auth.jsx';
import './styles.css';

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 40, color: '#e6ecf7', background: '#0b1220', minHeight: '100vh', fontFamily: 'Segoe UI, system-ui, sans-serif' }}>
          <h1 style={{ color: '#f87171' }}>Terjadi kesalahan pada aplikasi</h1>
          <pre style={{ whiteSpace: 'pre-wrap', background: '#141f36', padding: 16, borderRadius: 8 }}>{String(this.state.error)}</pre>
          <button style={{ background: '#0ea5e9', border: 0, borderRadius: 8, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' }} onClick={() => { this.setState({ error: null }); window.location.hash = '#/'; window.location.reload(); }}>Muat ulang aplikasi</button>
          <p style={{ color: '#4b5b7d', fontSize: 10, marginTop: 12 }}>build {typeof __APP_BUILD__ !== 'undefined' ? __APP_BUILD__ : 'dev'}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

if ('serviceWorker' in navigator && !import.meta.env.DEV) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <HashRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </HashRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
