import apiClient from './apiClient';

export const transactionService = {
    getAll: async () => {
        try {
            const response = await apiClient.get('/transactions');
            return response.data;
        } catch (error) {
            throw error.response?.data || { error: "Impossible de charger les transactions" };
        }
    },

    get: async (filters = {}) => {
        try {
            const response = await apiClient.get('/transactions', { 
                params: filters 
            });
            return response.data;
        } catch (error) {
            throw error.response?.data || { error: "Impossible de charger les transactions" };
        }
    },
    
    getById: async (id) => {
        try {
            const response = await apiClient.get(`/transactions/${id}`);
            return response.data;
        } catch (error) {
            throw error.response?.data || { error: "Impossible de charger la transaction" };
        }
    },

    getStats: async (month, year) => {
        try {
            const response = await apiClient.get('/transactions/stats', {
                params: { month, year }
            });
            return response.data;
        } catch (error) {
            throw error.response?.data || { error: "Impossible de charger les statistiques" };
        }
    },

    getTypes: async () => {
        try{
            const res = await apiClient.get('/transactions/types');
            return res.data;
        }catch (error) {
            throw error.response?.data || { error: "Impossible de charger les types de transaction" };
        }
    },

    delete: async (id) => {
        try{
            const res = await apiClient.delete(`/transactions/${id}`);
            return res.data;
        }catch (error) {
            throw error.response?.data || { error: "Impossible de supprimer la transaction" };
        }
    },

    create: async (transactionData) => {
        try {
            const response = await apiClient.post('/transactions', transactionData);
            return response.data;
        } catch (error) {
            throw error.response?.data || { error: "Erreur création" };
        }
    },

    update: async (id, transactionData) => {
        try {
            const response = await apiClient.put(`/transactions/${id}`, transactionData);
            return response.data;
        } catch (error) {
            throw error.response?.data || { error: "Erreur modification" };
        }
    },

    search: async (search) => {
        try{
            const encodedSearch = encodeURIComponent(search);
            const response = await apiClient.get(`/transactions/search/${encodedSearch}`);
            return response.data;
        }catch(error) {
            throw error.response?.data || { error: "Erreur recherche" };
        }
    },

    getSavingsAccountMonth: async (accountId, month, year) => {
        try {
            const response = await apiClient.get(`/transactions/savings/accounts/${accountId}/month`, {
                params: { month, year }
            });
            return response.data;
        } catch (error) {
            throw error.response?.data || { error: "Impossible de charger l'épargne du mois" };
        }
    },

    getSavingsAccountYear: async (accountId, year) => {
        try {
            const response = await apiClient.get(`/transactions/savings/accounts/${accountId}/year`, {
                params: { year }
            });
            return response.data;
        } catch (error) {
            throw error.response?.data || { error: "Impossible de charger l'épargne de l'année" };
        }
    },

    getSavingsAccountTotal: async (accountId) => {
        try {
            const response = await apiClient.get(`/transactions/savings/accounts/${accountId}/total`);
            return response.data;
        } catch (error) {
            throw error.response?.data || { error: "Impossible de charger l'épargne totale" };
        }
    }
};