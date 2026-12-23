
import api from "./api";


export const loginAdmin = async (username, password) => {

    const response = await api.post("/auth/login", {
        username,
        password
    });

    const data = response.data;

    // Persist login across browser restarts
    localStorage.setItem(
        "access_token",
        data.access_token
    );

    localStorage.setItem(
        "admin",
        JSON.stringify({
            id: data.id,
            username: data.username,
            email: data.email || null,
            role: data.role || "admin",
            is_active: data.is_active
        })
    );

    return data;
};


// Revoke backend session and clear local login
export const logoutAdmin = async () => {

    try {
        const token = localStorage.getItem("access_token");

        if (token) {
            await api.post("/auth/logout");
        }

    } catch (error) {
        console.error("Backend logout failed:", error);

    } finally {
        localStorage.removeItem("access_token");
        localStorage.removeItem("admin");
    }
};


export const getLoggedInAdmin = () => {

    const admin = localStorage.getItem("admin");

    try {
        return admin ? JSON.parse(admin) : null;
    } catch {
        return null;
    }
};


export const getLoggedInAdminProfile = async () => {
    const response = await api.get("/auth/me");
    return response.data;
};


export const isAuthenticated = () => {

    return !!localStorage.getItem("access_token");
};
