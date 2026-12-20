import apiClient from './apiClient';

export const groupService = {
    getAll: async () => {
        const res = await apiClient.get('/groups');
        return res.data;
    },
    getById: async (id) => {
        const res = await apiClient.get(`/groups/${id}`);
        return res.data;
    },
    create: async (data) => {
        const res = await apiClient.post('/groups', data);
        return res.data;
    },
    getStats: async (id) => {
        const res = await apiClient.get(`/groups/${id}/stats`);
        return res.data;
    },
    delete: async (id) => {
        try {
            const res = await apiClient.delete(`/groups/${id}`);
            return res.data;
        } catch (error) {
            throw error.response?.data || { error: "Impossible de supprimer le groupe" };
        }
    },
    invite: async (id, name) => {
        const res = await apiClient.post(`/groups/${id}/members`, { name });
        return res.data;
    },
    removeMember: async (id, userId) => {
        await apiClient.delete(`/groups/${id}/members/${userId}`);
    },
    getInvitations: async () => {
        const res = await apiClient.get('/groups/invitations');
        return res.data;
    },
    acceptInvitation: async (memberId) => {
        const res = await apiClient.post(`/groups/invitations/${memberId}/accept`);
        return res.data;
    },
    declineInvitation: async (memberId) => {
        await apiClient.delete(`/groups/invitations/${memberId}`);
    },
};