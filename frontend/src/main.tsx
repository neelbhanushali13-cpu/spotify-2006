import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { apiFetch } from './utils/apiClient'

// Global Fetch Interceptor to transparently redirect API calls to the apiClient
const originalFetch = window.fetch;
window.fetch = async function (input, init) {
  const url = typeof input === 'string' ? input : (input as Request).url;
  if (url.startsWith('http://localhost:5000/api/')) {
    const apiPath = url.replace('http://localhost:5000/api/', '');
    try {
      const result = await apiFetch(apiPath, init);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || 'Request failed' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }
  return originalFetch.apply(this, arguments as any);
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
