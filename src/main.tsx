import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import './styles.css';

// Import our routes
import { Route as rootRoute } from './routes/__root';
import { Route as indexRoute } from './routes/index';

// Create route tree
const routeTree = rootRoute.addChildren([indexRoute]);

// Create router instance
const router = createRouter({ routeTree });

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
