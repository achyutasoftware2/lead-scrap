import api from "./api";

export const startScraping = async (state, instituteType = "all") => {
    const response = await api.post("/scraper/start", {
        state,
        institute_type: instituteType,
    });
    return response.data;
};

export const getScraperStatus = async () => {
    const response = await api.get("/scraper/status");
    return response.data;
};

export const getScraperHistory = async (skip = 0, limit = 15) => {
    const response = await api.get("/scraper/history", {
        params: { skip, limit },
    });
    return response.data;
};

export const getScraperHistoryTable = async (request) => {
    const response = await api.get("/scraper/history/table", {
        params: {
            draw: request.draw,
            start: request.start,
            length: request.length,
            "search[value]": request.search.value,
            "order[0][column]": request.order[0]?.column ?? 0,
            "order[0][dir]": request.order[0]?.dir ?? "desc",
        },
    });
    return response.data;
};

export const exportScraperHistory = async () => {
    const response = await api.get("/scraper/history/export", {
        responseType: "blob",
    });
    return response.data;
};

export const getScraperJobDetails = async (jobId) => {
    const response = await api.get(`/scraper/history/${jobId}`);
    return response.data;
};
