import apiClient from './apiClient';

export const csvService = {
    uploadCsv: async (data) => {
        const res = await apiClient.post('/csv/upload', data);
        return res.data;
    }
};