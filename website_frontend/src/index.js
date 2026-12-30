import ReactDOM from 'react-dom/client';
import './index.css';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Site } from './Site';

const root = document.getElementById('root');

// Not BrowserRouter, which can't stop a host from leaving the event form with unsaved edits.
const router = createBrowserRouter([{ path: '*', element: <Site /> }]);
const site = <RouterProvider router={router} />;

if (root.hasChildNodes()) {
    ReactDOM.hydrateRoot(root, site);
} else {
    ReactDOM.createRoot(root).render(site);
}
