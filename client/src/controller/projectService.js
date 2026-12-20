import apiClient from './apiClient';

export const projectService = {
    getAll: async () => {
        const res = await apiClient.get('/projects');
        return res.data;
    },
    getById: async (id) => {
        const res = await apiClient.get(`/projects/${id}`);
        return res.data;
    },
    create: async (data) => {
        const res = await apiClient.post('/projects', data);
        return res.data;
    },
    update: async (id, data) => {
        const res = await apiClient.put(`/projects/${id}`, data);
        return res.data;
    },
    delete: async (id) => {
        try{
            const res = await apiClient.delete(`/projects/${id}`);
            return res.data;
        }catch (error) {
            throw error.response?.data || { error: "Impossible de supprimer le projet" };
        }
    },    
};