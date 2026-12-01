import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../theme.css';
import '../admin/common.css';
import './taixe.css';
import { AuthProvider } from '../auth/AuthContext';
import { RequireRole } from '../components/Shared';
import TaixeApp from './TaixeApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <RequireRole role="DRIVER">
        <TaixeApp />
      </RequireRole>
    </AuthProvider>
  </StrictMode>,
);
