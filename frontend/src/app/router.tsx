import { createBrowserRouter } from 'react-router';
import { ContactPage } from '@/sales/contacts/ContactPage';
import { ContactsPage } from '@/sales/contacts/ContactsPage';
import { DashboardPage } from '@/sales/dashboard/DashboardPage';
import { DealPage } from '@/sales/deals/DealPage';
import { DealsPage } from '@/sales/deals/DealsPage';
import { OrganizationPage } from '@/sales/organizations/OrganizationPage';
import { OrganizationsPage } from '@/sales/organizations/OrganizationsPage';
import { PipelinePage } from '@/sales/pipeline/PipelinePage';
import { Layout } from './Layout';
import { NotFoundPage } from './NotFoundPage';

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/organizations', element: <OrganizationsPage /> },
      { path: '/organizations/:id', element: <OrganizationPage /> },
      { path: '/contacts', element: <ContactsPage /> },
      { path: '/contacts/:id', element: <ContactPage /> },
      { path: '/deals', element: <DealsPage /> },
      { path: '/deals/:id', element: <DealPage /> },
      { path: '/pipeline', element: <PipelinePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
