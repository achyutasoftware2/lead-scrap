import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";
import api from "../services/api";
import { logoutAdmin } from "../services/auth";

function Settings() {
    const navigate = useNavigate();
    const [admin, setAdmin] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get("/auth/me")
            .then((response) => setAdmin(response.data))
            .catch((err) => setError(err.response?.data?.detail || "Unable to load admin profile"));
    }, []);

    const handleLogout = async () => {
        await logoutAdmin();
        navigate("/login", { replace: true });
    };

    return (
        <div>
            <div className="page-heading"><div><p className="eyebrow">System</p><h1>Admin Settings</h1></div></div>
            {error && <div className="error-state">{error}</div>}
            <section className="panel settings-card">
                <div className="settings-avatar">{admin?.username?.charAt(0)?.toUpperCase() || "A"}</div>
                <div className="settings-info">
                    <h2>{admin?.username || "Loading..."}</h2>
                    <p><ShieldCheck size={16} /> Active administrator account</p>
                </div>
                <dl className="settings-list">
                    <div><dt>User ID</dt><dd>{admin?.id || "-"}</dd></div>
                    <div><dt>Username</dt><dd>{admin?.username || "-"}</dd></div>
                    <div><dt>Status</dt><dd>{admin?.is_active ? "Active" : "Inactive"}</dd></div>
                </dl>
                <button type="button" className="danger-button" onClick={handleLogout}>
                    <LogOut size={17} /> Logout
                </button>
            </section>
        </div>
    );
}

export default Settings;
