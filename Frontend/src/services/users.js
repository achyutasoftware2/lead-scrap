import api from "./api";

export const listUsers = async () => {
    const res = await api.get("/users");
    return res.data;
};

export const createUser = async (payload) => {
    const res = await api.post("/users", payload);
    return res.data;
};

export const distributeLeads = async () => {
    const res = await api.post("/users/distribute-leads");
    return res.data;
};

export const getUserActivities = async () => {
    const res = await api.get("/users/activities");
    return res.data;
};

export const getMyLeads = async () => {
    const res = await api.get("/institutes/my-leads");
    return res.data;
};

export const updateLeadStatus = async (id, lead_status, extra = {}) => {
    const res = await api.patch(`/institutes/${id}/status`, { lead_status, ...extra });
    return res.data;
};

export const toggleUserActive = async (userId) => {
    const res = await api.patch(`/users/${userId}/toggle-active`);
    return res.data;
};

export const deleteUser = async (userId) => {
    const res = await api.delete(`/users/${userId}`);
    return res.data;
};

export const getUserDetails = async (userId) => {
    const res = await api.get(`/users/${userId}/details`);
    return res.data;
};

export const getUserConvertedStats = async (mode = "all", value = "") => {
    const res = await api.get("/users/converted-stats", { params: { mode, value } });
    return res.data;
};

export const updateUser = async (userId, payload) => {
    const res = await api.put(`/users/${userId}`, payload);
    return res.data;
};
