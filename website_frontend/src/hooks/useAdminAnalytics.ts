import { getAdminAccounts, getAdminAnalytics, getAdminEvents } from 'services/adminAnalytics';
import { adminWalletSummary } from 'services/wallet';
import { useRead } from './useRead';

// The API client attaches a current token to each request, so a token refresh doesn't reload the
// dashboard. Import this file directly rather than through hooks/index.js, so it stays in the
// admin-only download.
export const useAdminRead = useRead;

export const useAdminAnalytics = () => useAdminRead(getAdminAnalytics);
export const useAdminEvents = () => useAdminRead(getAdminEvents);
export const useAdminAccounts = () => useAdminRead(getAdminAccounts);
export const useAdminWalletSummary = () => useAdminRead(adminWalletSummary);
