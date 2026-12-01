import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../theme.css';
import './common.css';
import './admin.css';
import { AuthProvider } from '../auth/AuthContext';
import { RequireRole } from '../components/Shared';
import AdminApp from './AdminApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <RequireRole role="ADMIN">
        <AdminApp />
      </RequireRole>
    </AuthProvider>
  </StrictMode>,
);
