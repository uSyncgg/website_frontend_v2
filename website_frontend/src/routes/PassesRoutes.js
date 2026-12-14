import { Route, Routes } from 'react-router';

import PassSelection from 'pages/Passes/PassSelection/PassSelection';
import PassPayment from 'pages/Passes/PassPayment/PassPayment';
import PassReceipt from 'pages/Passes/PassReceipt/PassReceipt';

const PassesRoutes = () => (
    <Routes>
        {/* Pass order steps, keyed only by passOrderId */}
        <Route path="order/:passOrderId/payment" element={<PassPayment />} />
        <Route path="order/:passOrderId/receipt" element={<PassReceipt />} />

        {/* Generic fallback, powers pass selection for every event (slug may be multi-segment) */}
        <Route path="*" element={<PassSelection />} />
    </Routes>
);

export default PassesRoutes;
