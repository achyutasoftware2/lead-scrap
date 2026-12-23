
import api from "./api";

export const getDashboardStats = async (params = {}) => {
    const cleanParams = {};
    if (params.start_date) cleanParams.start_date = params.start_date;
    if (params.end_date) cleanParams.end_date = params.end_date;
    const response = await api.get("/dashboard/stats", { params: cleanParams });
    return response.data;
};
