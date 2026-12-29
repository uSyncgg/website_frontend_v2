import { environment } from 'config/environment';
import apiClient from './apiClient';
import type { ApiResponse } from 'types/api';

// Kept apart from adminAnalytics.ts so this small check is all that loads before the backend
// confirms the visitor is an admin. Resolves for admins and rejects with 401/403 for others.
export const checkAdminAccess = () => {
    if (environment.REACT_APP_ADMIN_ANALYTICS_MOCK) return Promise.resolve();
    return apiClient.get<ApiResponse<'/admin/access', 'get'>>('/admin/access');
};
