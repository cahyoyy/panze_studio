import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { verifySupabaseConnection } from './utils/verifySupabaseConnection'

// Verify Supabase connection on startup
verifySupabaseConnection()
  .then(isConnected => {
    if (isConnected) {
      console.log('✅ Application ready - Supabase connection verified');
    } else {
      console.warn('⚠️ Application starting with Supabase connection issues');
    }
  })
  .catch(err => {
    console.error('Error during Supabase connection verification:', err);
  });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
