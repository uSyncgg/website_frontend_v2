import { Navigate, Route, Routes, useLocation, useParams } from 'react-router';

import PassSelection from 'pages/Passes/PassSelection/PassSelection';
import PassPayment from 'pages/Passes/PassPayment/PassPayment';
import PassReceipt from 'pages/Passes/PassReceipt/PassReceipt';

// Old pass order links (open tabs, in-flight Stripe returns) used /passes/registration/:id/... Keeps the query
// string, which carries Stripe's redirect_status on a return.
const ToPassOrderPage = ({ step }) => {
    const { passOrderId } = useParams();
    const { search } = useLocation();
    return <Navigate to={`/passes/order/${passOrderId}/${step}${search}`} replace />;
};

const PassesRoutes = () => (
    <Routes>
        {/* Pass order steps, keyed only by passOrderId */}
        <Route path="order/:passOrderId/payment" element={<PassPayment />} />
        <Route path="order/:passOrderId/receipt" element={<PassReceipt />} />
        <Route path="registration/:passOrderId/payment" element={<ToPassOrderPage step="payment" />} />
        <Route path="registration/:passOrderId/receipt" element={<ToPassOrderPage step="receipt" />} />

        {/* Generic fallback, powers pass selection for every event (slug may be multi-segment) */}
        <Route path="*" element={<PassSelection />} />
    </Routes>
);

export default PassesRoutes;
