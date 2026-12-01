import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../theme.css';
import '../admin/common.css';
import './quay.css';
import { AuthProvider } from '../auth/AuthContext';
import { RequireRole } from '../components/Shared';
import QuayApp from './QuayApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <RequireRole role="STAFF">
        <QuayApp />
      </RequireRole>
    </AuthProvider>
  </StrictMode>,
);
