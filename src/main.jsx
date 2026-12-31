import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './style.css';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('Opportunity Hub render error:', error, info);
  }
  render() {
    if (this.state.error) {
      return React.createElement('main', { style: { maxWidth: 680, margin: '48px auto', padding: 24, fontFamily: 'Arial,sans-serif', color: '#17231e' } },
        React.createElement('h1', null, 'Opportunity Hub Uganda'),
        React.createElement('h2', null, 'We hit a loading problem'),
        React.createElement('p', null, 'The page started, but an application error stopped it from displaying.'),
        React.createElement('pre', { style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', padding: 16, background: '#f3f4f2', borderRadius: 8 } }, String(this.state.error?.message || this.state.error)),
        React.createElement('button', { onClick: () => window.location.reload(), style: { padding: '12px 18px', background: '#174d3c', color: 'white', border: 0, borderRadius: 8 } }, 'Reload page')
      );
    }
    return this.props.children;
  }
}

window.addEventListener('error', (event) => {
  const root = document.getElementById('root');
  if (root && !root.textContent.trim()) {
    root.innerHTML = '<main style="max-width:680px;margin:48px auto;padding:24px;font-family:Arial,sans-serif;color:#17231e"><h1>Opportunity Hub Uganda</h1><h2>We hit a loading problem</h2><p>A browser script could not start correctly.</p><pre id="startup-error" style="white-space:pre-wrap;overflow-wrap:anywhere;padding:16px;background:#f3f4f2;border-radius:8px"></pre></main>';
    const details = document.getElementById('startup-error');
    if (details) details.textContent = event.message || 'A script failed to load.';
  }
});
window.addEventListener('unhandledrejection', (event) => {
  console.error('Opportunity Hub unhandled promise rejection:', event.reason);
});

const root = createRoot(document.getElementById('root'));
root.render(
  React.createElement(AppErrorBoundary, null,
    React.createElement(React.StrictMode, null, React.createElement(App))
  )
);
