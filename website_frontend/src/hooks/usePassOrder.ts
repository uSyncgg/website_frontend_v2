import { useAsync } from './useEvents';
import { getEventPasses, getPassOrderReceipt } from 'services/pass_orders';

export function useEventPasses(path: string) {
    return useAsync(() => getEventPasses({ path }), [path]);
}

export function usePassOrderReceipt(passOrderId: string) {
    return useAsync(() => getPassOrderReceipt({ pass_order_id: passOrderId }), [passOrderId]);
}
