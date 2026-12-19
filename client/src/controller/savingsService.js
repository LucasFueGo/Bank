import apiClient from './apiClient';

export const savingsService = {
    getAll: async () => {
        const res = await apiClient.get('/savings');
        return res.data;
    },
    add: async ({ iban, label }) => {
        const res = await apiClient.post('/savings', { iban, label });
        return res.data;
    },
    remove: async (id) => {
        await apiClient.delete(`/savings/${id}`);
    },
};