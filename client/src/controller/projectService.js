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
        const res = await apiClient.delete(`/projects/${id}`);
        return res.data;
    },
    invite: async (id, name) => {
        const res = await apiClient.post(`/projects/${id}/members`, { name });
        return res.data;
    },
    removeMember: async (id, userId) => {
        await apiClient.delete(`/projects/${id}/members/${userId}`);
    },
    getInvitations: async () => {
        const res = await apiClient.get('/projects/invitations');
        return res.data;
    },
    acceptInvitation: async (memberId) => {
        const res = await apiClient.post(`/projects/invitations/${memberId}/accept`);
        return res.data;
    },
    declineInvitation: async (memberId) => {
        await apiClient.delete(`/projects/invitations/${memberId}`);
    },   
};