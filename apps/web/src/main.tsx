import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@fairseat/ui';
import { api, registerDevice } from './lib/api';
import { getDeviceKey } from './features/security/device-key';
import { routes } from './routes';
import { CityProvider } from './lib/city';
import './index.css';

const router = createBrowserRouter(routes);
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

// Create (or load) this browser's ticket key before the first request.
await getDeviceKey().catch(() => undefined);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider api={api} onSignedIn={registerDevice}>
        <CityProvider>
          <RouterProvider router={router} />
        </CityProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
