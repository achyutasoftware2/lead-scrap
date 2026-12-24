import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    CheckCircle2,
    Building2,
    Users,
    Rocket,
    User,
    Lock,
    Eye,
    EyeOff,
    LogIn,
    Target,
} from "lucide-react";

import { loginAdmin } from "../services/auth";
import api from "../services/api";

function Login() {
    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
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
        } catch (err) {
            setError(err.response?.data?.detail || "Invalid username or password.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "24px",
                background:
                    "radial-gradient(circle at 90% 10%, rgba(255, 123, 28, 0.22) 0%, transparent 40%), radial-gradient(circle at 10% 90%, rgba(255, 155, 61, 0.18) 0%, transparent 42%), linear-gradient(135deg, #f8fafc 0%, #fff7ed 50%, #f1f5f9 100%)",
            }}
        >
            <div
                style={{
                    width: "min(1120px, 100%)",
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                    gap: "40px",
                    alignItems: "center",
                }}
            >
                {/* Left Hero Section */}
                <div style={{ display: "grid", gap: "20px", padding: "10px 0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <div
                                style={{
                                    width: "44px",
                                    height: "44px",
                                    borderRadius: "14px",
                                    background: "linear-gradient(135deg, #ff7b1c 0%, #e05f00 100%)",
                                    color: "#fff",
                                    display: "grid",
                                    placeItems: "center",
                                    fontWeight: 900,
                                    fontSize: "22px",
                                    boxShadow: "0 10px 24px rgba(255, 123, 28, 0.35)",
                                }}
                            >
                                A
                            </div>
                            <div style={{ lineHeight: 1.1 }}>
                                <strong style={{ display: "block", fontSize: "20px", color: "#0f172a" }}>Achyuta</strong>
                                <span style={{ fontSize: "15px", fontWeight: 700, color: "#ff7b1c" }}>Software</span>
                            </div>
                        </div>
                        <div style={{ width: "1px", height: "34px", background: "#cbd5e1" }} />
                        <div style={{ fontSize: "12px", color: "#475569", fontWeight: 600, lineHeight: 1.35 }}>
                            Innovative Solutions<br />for a Smarter Tomorrow
                        </div>
                    </div>

                    <div>
                        <span
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                padding: "7px 14px",
                                borderRadius: "999px",
                                background: "rgba(255, 123, 28, 0.14)",
                                color: "#e05f00",
                                fontSize: "13px",
                                fontWeight: 700,
                                marginBottom: "14px",
                            }}
                        >
                            <Target size={15} /> ERP Lead Generator
                        </span>
                        <h1
                            style={{
                                margin: 0,
                                fontSize: "clamp(32px, 4.2vw, 48px)",
                                fontWeight: 800,
                                lineHeight: 1.12,
                                color: "#0f172a",
                                letterSpacing: "-0.02em",
                            }}
                        >
                            Find the Right<br />
                            <span style={{ color: "#ff7b1c" }}>ERP Leads</span>
                        </h1>
                        <p style={{ margin: "14px 0 0", fontSize: "15px", color: "#475569", maxWidth: "420px", lineHeight: 1.55 }}>
                            Discover and manage high-quality ERP leads from trusted sources across India.
                        </p>
                    </div>

                    <div style={{ display: "grid", gap: "10px", fontSize: "14px", fontWeight: 600, color: "#1e293b" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <CheckCircle2 size={18} color="#ff7b1c" /> Smart Lead Discovery
                        </span>
                        <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <CheckCircle2 size={18} color="#ff7b1c" /> Data-Driven Insights
                        </span>
                        <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <CheckCircle2 size={18} color="#ff7b1c" /> Grow Your Business Faster
                        </span>
                    </div>

                    <div
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "18px",
                            padding: "16px 20px",
                            borderRadius: "16px",
                            background: "rgba(255, 255, 255, 0.85)",
                            border: "1px solid rgba(255, 123, 28, 0.2)",
                            boxShadow: "0 10px 26px rgba(15, 23, 42, 0.06)",
                            width: "fit-content",
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Building2 size={20} color="#ff7b1c" />
                            <div style={{ lineHeight: 1.2 }}>
                                <strong style={{ display: "block", fontSize: "15px", color: "#0f172a" }}>10K+</strong>
                                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>Institutes</span>
                            </div>
                        </div>
                        <div style={{ width: "1px", background: "#e2e8f0" }} />
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Users size={20} color="#ff7b1c" />
                            <div style={{ lineHeight: 1.2 }}>
                                <strong style={{ display: "block", fontSize: "15px", color: "#0f172a" }}>100%</strong>
                                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>Verified Data</span>
                            </div>
                        </div>
                        <div style={{ width: "1px", background: "#e2e8f0" }} />
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Rocket size={20} color="#ff7b1c" />
                            <div style={{ lineHeight: 1.2 }}>
                                <strong style={{ display: "block", fontSize: "15px", color: "#0f172a" }}>Boost</strong>
                                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>Your Growth</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Login Card */}
                <div
                    style={{
                        background: "#ffffff",
                        borderRadius: "24px",
                        padding: "36px 32px",
                        boxShadow: "0 24px 60px rgba(15, 23, 42, 0.12)",
                        border: "1px solid rgba(255, 123, 28, 0.18)",
                    }}
                >
                    <div style={{ textAlign: "center", marginBottom: "24px" }}>
                        <div
                            style={{
                                width: "58px",
                                height: "58px",
                                margin: "0 auto 14px",
                                borderRadius: "50%",
                                background: "rgba(255, 123, 28, 0.14)",
                                color: "#ff7b1c",
                                display: "grid",
                                placeItems: "center",
                                fontWeight: 900,
                                fontSize: "26px",
                            }}
                        >
                            A
                        </div>
                        <h2 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>
                            ERP Lead Generator
                        </h2>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "10px" }}>
                            <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
                            <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>Admin & Sales Login</span>
                            <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
                        </div>
                    </div>

                    {error && (
                        <div className="error-message" style={{ marginBottom: "14px" }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleLogin} style={{ display: "grid", gap: "16px" }}>
                        <div>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 700, color: "#0f172a", marginBottom: "6px" }}>
                                <User size={15} color="#ff7b1c" /> Username or Email
                            </label>
                            <div style={{ position: "relative" }}>
                                <User size={16} color="#94a3b8" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)" }} />
                                <input
                                    type="text"
                                    required
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="Enter your username or email"
                                    style={{
                                        width: "100%",
                                        height: "46px",
                                        padding: "0 14px 0 40px",
                                        borderRadius: "12px",
                                        border: "1px solid #cbd5e1",
                                        background: "#f8fafc",
                                        color: "#0f172a",
                                        fontSize: "14px",
                                        outline: "none",
                                    }}
                                />
                            </div>
                        </div>

                        <div>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 700, color: "#0f172a", marginBottom: "6px" }}>
                                <Lock size={15} color="#ff7b1c" /> Password
                            </label>
                            <div style={{ position: "relative" }}>
                                <Lock size={16} color="#94a3b8" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)" }} />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    style={{
                                        width: "100%",
                                        height: "46px",
                                        padding: "0 42px 0 40px",
                                        borderRadius: "12px",
                                        border: "1px solid #cbd5e1",
                                        background: "#f8fafc",
                                        color: "#0f172a",
                                        fontSize: "14px",
                                        outline: "none",
                                    }}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    style={{
                                        position: "absolute",
                                        right: "10px",
                                        top: "50%",
                                        transform: "translateY(-50%)",
                                        border: 0,
                                        background: "transparent",
                                        color: "#64748b",
                                        padding: "4px",
                                        display: "grid",
                                        placeItems: "center",
                                    }}
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px" }}>
                            <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#475569", fontWeight: 600, cursor: "pointer" }}>
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    style={{ accentColor: "#ff7b1c" }}
                                />
                                Remember Me
                            </label>
                            <span style={{ color: "#e05f00", fontWeight: 700, fontSize: "12px" }}>
                                Forgot Password?
                            </span>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="primary-button"
                            style={{
                                width: "100%",
                                height: "48px",
                                borderRadius: "12px",
                                fontSize: "15px",
                                fontWeight: 800,
                                marginTop: "4px",
                            }}
                        >
                            <LogIn size={18} /> {loading ? "Logging in..." : "Login"}
                        </button>
                    </form>

                    <div style={{ textAlign: "center", marginTop: "22px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                            <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
                            <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Secure & Trusted</span>
                            <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
                        </div>
                        <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                            © 2026 <strong style={{ color: "#ff7b1c" }}>Achyuta Software</strong>. All Rights Reserved.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Login;
