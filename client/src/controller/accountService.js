import apiClient from './apiClient';

export const accountService = {
    changePassword: async (currentPassword, newPassword) => {
        await apiClient.put('/auth/password', { currentPassword, newPassword });
    },
};