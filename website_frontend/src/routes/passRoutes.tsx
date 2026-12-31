import { Route } from 'react-router';

import PassSelection from 'pages/Passes/PassSelection/PassSelection';
import PassPayment from 'pages/Passes/PassPayment/PassPayment';
import PassReceipt from 'pages/Passes/PassReceipt/PassReceipt';
import { ROUTE_PATHS } from './routePaths';

// Elements rather than a component, because full paths only match in the main route table. In a nested <Routes>, the
// payment page would open pass selection.
export const passRoutes = (
    <>
        <Route path={ROUTE_PATHS.passPayment} element={<PassPayment />} />
        <Route path={ROUTE_PATHS.passReceipt} element={<PassReceipt />} />
        <Route path={ROUTE_PATHS.passes} element={<PassSelection />} />
    </>
);
