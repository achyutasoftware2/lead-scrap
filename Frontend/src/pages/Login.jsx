import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Lock, Eye, EyeOff, ArrowRight, CheckCircle2, Building2, PhoneCall, TrendingUp, ShieldCheck } from "lucide-react";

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
                padding: "32px 24px",
                background:
                    "radial-gradient(circle at 18% 22%, rgba(207, 161, 44, 0.28) 0%, transparent 40%), radial-gradient(circle at 82% 78%, rgba(226, 237, 237, 0.65) 0%, transparent 45%), linear-gradient(135deg, #344744 0%, #465C59 42%, #8fa8a4 78%, #E2EDED 100%)",
            }}
        >
            <div
                className="animate-fade-up"
                style={{
                    width: "min(980px, 100%)",
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
                    gap: "44px",
                    alignItems: "center",
                    padding: "clamp(24px, 4vw, 46px)",
                    borderRadius: "32px",
                    background: "rgba(253, 252, 250, 0.09)",
                    backdropFilter: "blur(14px)",
                    WebkitBackdropFilter: "blur(14px)",
                    border: "1px solid rgba(253, 252, 250, 0.24)",
                    boxShadow: "0 30px 80px rgba(30, 44, 42, 0.28)",
                }}
            >
                {/* Left Rich Glass Hero */}
                <div style={{ display: "grid", gap: "18px", color: "#FDFCFA" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div
                            style={{
                                width: "46px",
                                height: "46px",
                                borderRadius: "13px",
                                background: "linear-gradient(135deg, #CFA12C 0%, #b88c1e 100%)",
                                color: "#FDFCFA",
                                display: "grid",
                                placeItems: "center",
                                fontWeight: 900,
                                fontSize: "22px",
                                boxShadow: "0 10px 24px rgba(0, 0, 0, 0.2)",
                            }}
                        >
                            A
                        </div>
                        <div style={{ lineHeight: 1.15 }}>
                            <strong style={{ display: "block", fontSize: "21px", color: "#FDFCFA" }}>Achyuta</strong>
                            <span style={{ fontSize: "14px", fontWeight: 700, color: "#CFA12C" }}>Software</span>
                        </div>
                    </div>

                    <span
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            width: "fit-content",
                            padding: "6px 14px",
                            borderRadius: "999px",
                            background: "rgba(253, 252, 250, 0.14)",
                            border: "1px solid rgba(253, 252, 250, 0.28)",
                            fontSize: "12px",
                            fontWeight: 700,
                            color: "#FDFCFA",
                        }}
                    >
                        <ShieldCheck size={14} color="#CFA12C" /> Trusted by Education ERP Sales Teams
                    </span>

                    <h1
                        style={{
                            margin: 0,
                            fontSize: "clamp(34px, 4.5vw, 48px)",
                            fontWeight: 800,
                            lineHeight: 1.12,
                            color: "#FDFCFA",
                            letterSpacing: "-0.02em",
                        }}
                    >
                        Find the Right<br />
                        <span style={{ color: "#CFA12C" }}>ERP Leads</span>
                    </h1>

                    <p style={{ margin: 0, fontSize: "15px", color: "rgba(253, 252, 250, 0.9)", maxWidth: "380px", lineHeight: 1.55 }}>
                        Discover, assign, and convert high-quality School, College &amp; Coaching ERP leads across India.
                    </p>

                    <div style={{ display: "grid", gap: "10px", marginTop: "4px" }}>
                        {[
                            "Smart Multi-Source Lead Discovery",
                            "Automatic Equal Team Distribution",
                            "Today's Follow-up & Activity Tracking",
                        ].map((item) => (
                            <span key={item} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", fontWeight: 600, color: "#FDFCFA" }}>
                                <CheckCircle2 size={17} color="#CFA12C" /> {item}
                            </span>
                        ))}
                    </div>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                            gap: "10px",
                            marginTop: "6px",
                        }}
                    >
                        {[
                            { icon: Building2, value: "10K+", label: "Institutes" },
                            { icon: PhoneCall, value: "100%", label: "Phone Ready" },
                            { icon: TrendingUp, value: "3x", label: "Faster Sales" },
                        ].map(({ icon: Icon, value, label }) => (
                            <div
                                key={label}
                                style={{
                                    padding: "12px",
                                    borderRadius: "14px",
                                    background: "rgba(253, 252, 250, 0.14)",
                                    border: "1px solid rgba(253, 252, 250, 0.25)",
                                    backdropFilter: "blur(10px)",
                                }}
                            >
                                <Icon size={16} color="#CFA12C" />
                                <strong style={{ display: "block", fontSize: "18px", color: "#FDFCFA", marginTop: "4px" }}>{value}</strong>
                                <span style={{ fontSize: "11px", color: "rgba(253, 252, 250, 0.85)", fontWeight: 600 }}>{label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Frosted Glass Login Card */}
                <div
                    style={{
                        background: "rgba(253, 252, 250, 0.78)",
                        backdropFilter: "blur(20px)",
                        WebkitBackdropFilter: "blur(20px)",
                        borderRadius: "28px",
                        padding: "38px 32px",
                        border: "1px solid rgba(253, 252, 250, 0.75)",
                        boxShadow: "0 24px 60px rgba(43, 59, 56, 0.22)",
                    }}
                >
                    <div style={{ textAlign: "center", marginBottom: "24px" }}>
                        <div
                            style={{
                                width: "52px",
                                height: "52px",
                                margin: "0 auto 12px",
                                borderRadius: "50%",
                                background: "linear-gradient(135deg, #CFA12C 0%, #b88c1e 100%)",
                                color: "#FDFCFA",
                                display: "grid",
                                placeItems: "center",
                                fontWeight: 900,
                                fontSize: "24px",
                                boxShadow: "0 8px 20px rgba(207, 161, 44, 0.35)",
                            }}
                        >
                            A
                        </div>
                        <h2 style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: "#2b3b38" }}>
                            ERP Lead Generator
                        </h2>
                        <p style={{ margin: "6px 0 0", fontSize: "13px", fontWeight: 600, color: "#4f6461" }}>
                            Admin & Sales Login
                        </p>
                    </div>

                    {error && (
                        <div className="error-message" style={{ marginBottom: "14px" }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleLogin} style={{ display: "grid", gap: "14px" }}>
                        <div style={{ position: "relative" }}>
                            <User size={16} color="#465C59" style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)" }} />
                            <input
                                type="text"
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Username or Email"
                                style={{
                                    width: "100%",
                                    height: "46px",
                                    padding: "0 16px 0 42px",
                                    borderRadius: "14px",
                                    border: "1px solid rgba(190, 208, 206, 0.8)",
                                    background: "rgba(253, 252, 250, 0.65)",
                                    color: "#2b3b38",
                                    fontSize: "14px",
                                    outline: "none",
                                }}
                            />
                        </div>

                        <div style={{ position: "relative" }}>
                            <Lock size={16} color="#465C59" style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)" }} />
                            <input
                                type={showPassword ? "text" : "password"}
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Password"
                                style={{
                                    width: "100%",
                                    height: "46px",
                                    padding: "0 42px 0 42px",
                                    borderRadius: "14px",
                                    border: "1px solid rgba(190, 208, 206, 0.8)",
                                    background: "rgba(253, 252, 250, 0.65)",
                                    color: "#2b3b38",
                                    fontSize: "14px",
                                    outline: "none",
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                style={{
                                    position: "absolute",
                                    right: "12px",
                                    top: "50%",
                                    transform: "translateY(-50%)",
                                    border: 0,
                                    background: "transparent",
                                    color: "#465C59",
                                    padding: "4px",
                                    display: "grid",
                                    placeItems: "center",
                                }}
                                aria-label="Toggle password visibility"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", padding: "0 2px" }}>
                            <label style={{ display: "flex", alignItems: "center", gap: "7px", color: "#2b3b38", fontWeight: 600, cursor: "pointer" }}>
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    style={{ accentColor: "#465C59" }}
                                />
                                Remember Me
                            </label>
                            <span style={{ color: "#b88c1e", fontWeight: 700 }}>
                                Forgot Password?
                            </span>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                width: "100%",
                                height: "46px",
                                borderRadius: "999px",
                                border: 0,
                                background: "linear-gradient(135deg, #465C59 0%, #344744 100%)",
                                color: "#FDFCFA",
                                fontSize: "15px",
                                fontWeight: 700,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "8px",
                                marginTop: "6px",
                                boxShadow: "0 10px 24px rgba(52, 71, 68, 0.28)",
                            }}
                        >
                            <ArrowRight size={17} /> {loading ? "Logging in..." : "Login"}
                        </button>
                    </form>

                    <p style={{ margin: "20px 0 0", textAlign: "center", fontSize: "12px", color: "#4f6461" }}>
                        © 2026 <strong style={{ color: "#465C59" }}>Achyuta Software</strong>. All Rights Reserved.
                    </p>
                </div>
            </div>
        </div>
    );
}

export default Login;
