import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { AuthProvider } from './context/AuthContext';
import { SocialProvider } from './context/SocialContext';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <SocialProvider>
        <App />
      </SocialProvider>
    </AuthProvider>
  </StrictMode>,
);
