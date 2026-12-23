
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

import api from "../services/api";
import { logoutAdmin } from "../services/auth";

function ProtectedRoute() {

    const [loading, setLoading] = useState(true);
    const [authorized, setAuthorized] = useState(false);

    useEffect(() => {

        let mounted = true;

        const verifyAdmin = async () => {

            const token = localStorage.getItem("access_token");

            if (!token) {
                if (mounted) {
                    setLoading(false);
                    setAuthorized(false);
                }
                return;
            }

            try {

                await api.get("/auth/me");

                if (mounted) {
                    setAuthorized(true);
                }

            } catch {

                await logoutAdmin();

                if (mounted) {
                    setAuthorized(false);
                }

            } finally {

                if (mounted) {
                    setLoading(false);
                }
            }
        };

        verifyAdmin();

        return () => {
            mounted = false;
        };

    }, []);

    if (loading) {
        return (
            <div style={{ padding: "30px", textAlign: "center" }}>
                Verifying Admin Session...
            </div>
        );
    }

    if (!authorized) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
