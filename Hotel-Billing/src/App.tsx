import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SuperAdminAuthProvider } from './context/SuperAdminAuthContext';
import { IndustryProvider } from './context/IndustryContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary } from './common/ErrorBoundary';
import { AppRoutes } from './routes/AppRoutes';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <SuperAdminAuthProvider>
              <IndustryProvider>
                <AppRoutes />
              </IndustryProvider>
            </SuperAdminAuthProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
