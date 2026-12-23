
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { loginAdmin } from "../services/auth";
import api from "../services/api";

function Login() {

    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!localStorage.getItem("access_token")) return;

        let active = true;
        api.get("/auth/me")
            .then((res) => {
                if (active) {
                    const role = res?.data?.role;
                    navigate(role === "user" ? "/user/leads" : "/dashboard", { replace: true });
                }
            })
            .catch(() => {
                localStorage.removeItem("access_token");
                localStorage.removeItem("admin");
            });

        return () => {
            active = false;
        };
    }, [navigate]);

    const handleLogin = async (e) => {

        e.preventDefault();

        setError("");
        setLoading(true);

        try {

            const res = await loginAdmin(username.trim(), password);
            const role = res?.role || JSON.parse(localStorage.getItem("admin") || "{}")?.role;
            navigate(role === "user" ? "/user/leads" : "/dashboard", { replace: true });

            navigate("/dashboard", { replace: true });

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                (err.code === "ERR_NETWORK"
                    ? "Backend se connect nahi ho pa raha. Server chal raha hai ya nahi check karein."
                    : "Login failed. Please try again.")
            );

        } finally {

            setLoading(false);
        }
    };

    return (
        <div className="login-container">

            <div className="login-card">

                <h1>ERP Lead Generator</h1>

                <p>Admin Login</p>

                {error && (
                    <div className="error-message">
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin}>

                    <label>Username</label>

                    <input
                        type="text"
                        placeholder="Enter username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <button type="submit" disabled={loading}>

                        {loading ? "Logging in..." : "Login"}

                    </button>

                </form>

            </div>

        </div>
    );
}

export default Login;
