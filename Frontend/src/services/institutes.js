
import api from "./api";

// Get all institutes with search, filters and pagination
export const getInstitutes = async (params = {}) => {
    const response = await api.get("/institutes", {
        params: {
            skip: params.skip ?? 0,
            limit: params.limit ?? 10,
            search: params.search || undefined,
            institute_type: params.institute_type || undefined,
            state: params.state || undefined,
            district: params.district || undefined,
            lead_status: params.lead_status || undefined,
            lead_priority: params.lead_priority || undefined,
        },
    });

    return response.data;
};

export const getInstitutesTable = async (request, filters = {}) => {
    const response = await api.get("/institutes/table", {
        params: {
            draw: request.draw,
            start: request.start,
            length: request.length,
            "search[value]": request.search.value,
            "order[0][column]": request.order[0]?.column ?? 0,
            "order[0][dir]": request.order[0]?.dir ?? "asc",
            institute_type: filters.institute_type || undefined,
            lead_status: filters.lead_status || undefined,
            lead_priority: filters.lead_priority || undefined,
            assigned_to_id: filters.assigned_to_id || undefined,
            followup_date: filters.followup_date || undefined,
        },
    });
    return response.data;
};

// Get single institute by ID
export const getInstitute = async (id) => {
    const response = await api.get(`/institutes/${id}`);
    return response.data;
};

// Create new institute
export const createInstitute = async (data) => {
    const response = await api.post("/institutes", data);
    return response.data;
};

// Update institute
export const updateInstitute = async (id, data) => {
    const response = await api.put(`/institutes/${id}`, data);
    return response.data;
};

// Delete institute
export const deleteInstitute = async (id) => {
    const response = await api.delete(`/institutes/${id}`);
    return response.data;
};
