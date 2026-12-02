import { useEffect } from 'react';
import { createBrowserRouter, RouterProvider, useLocation } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { HomePage } from '@/pages/public/HomePage';
import { AboutPage } from '@/pages/public/AboutPage';
import { ServicesPage } from '@/pages/public/ServicesPage';
import { ProductsPage } from '@/pages/public/ProductsPage';
import { StationsPage } from '@/pages/public/StationsPage';
import { WholesalePage } from '@/pages/public/WholesalePage';
import { LogisticsPage } from '@/pages/public/LogisticsPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { NewsPage } from '@/pages/public/NewsPage';
import { NewsDetailPage } from '@/pages/public/NewsDetailPage';
import { NotFoundPage } from '@/pages/public/NotFoundPage';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminStationsPage } from '@/pages/admin/AdminStationsPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminServicesPage } from '@/pages/admin/AdminServicesPage';
import { AdminRequestsPage } from '@/pages/admin/AdminRequestsPage';
import { AdminMessagesPage } from '@/pages/admin/AdminMessagesPage';
import { AdminNewsPage } from '@/pages/admin/AdminNewsPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <>
        <ScrollToTop />
        <PublicLayout />
      </>
    ),
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'services', element: <ServicesPage /> },
      { path: 'products', element: <ProductsPage /> },
      { path: 'stations', element: <StationsPage /> },
      { path: 'wholesale', element: <WholesalePage /> },
      { path: 'logistics', element: <LogisticsPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'news', element: <NewsPage /> },
      { path: 'news/:slug', element: <NewsDetailPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin/login',
    element: <AdminLoginPage />,
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: 'stations', element: <AdminStationsPage /> },
      { path: 'products', element: <AdminProductsPage /> },
      { path: 'services', element: <AdminServicesPage /> },
      { path: 'requests', element: <AdminRequestsPage /> },
      { path: 'messages', element: <AdminMessagesPage /> },
      { path: 'news', element: <AdminNewsPage /> },
      {
        path: 'users',
        element: (
          <ProtectedRoute requireAdmin>
            <AdminUsersPage />
          </ProtectedRoute>
        ),
      },
      { path: 'settings', element: <AdminSettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '*',
    element: (
      <>
        <ScrollToTop />
        <PublicLayout />
      </>
    ),
    children: [{ path: '*', element: <NotFoundPage /> }],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
