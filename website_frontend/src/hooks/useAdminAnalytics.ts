import { getAdminAccounts, getAdminAnalytics, getAdminEvents } from 'services/adminAnalytics';
import { adminWalletSummary } from 'services/wallet';
import { useRead } from './useRead';

// The API client attaches a current token to each request, so a token refresh doesn't reload the
// dashboard. Import this file directly rather than through hooks/index.js, so it stays in the
// admin-only download.
export const useAdminAnalytics = () => useRead(getAdminAnalytics);
export const useAdminEvents = () => useRead(getAdminEvents);
export const useAdminAccounts = () => useRead(getAdminAccounts);
export const useAdminWalletSummary = () => useRead(adminWalletSummary);
