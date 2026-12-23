import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Building2,
    GraduationCap,
    School,
    Users,
    AlertTriangle,
    BadgeCheck,
    Plus,
    ArrowRight,
    Eye,
    Pencil,
    Trash2,
} from "lucide-react";
import {
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    AreaChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import { getDashboardStats } from "../services/dashboard";
import { deleteInstitute, getInstitutes } from "../services/institutes";
import { getUserConvertedStats } from "../services/users";
import Toast from "../components/Toast";

const PIE_COLORS = ["#ff7b1c", "#ff9b3d", "#334155"];

function StatCard({ icon: Icon, label, sublabel, value, featured, delayClass }) {
    return (
        <div className={`stat-card ${featured ? "featured-lime" : ""} ${delayClass || ""}`}>
            <div className="stat-card-top">
                <div className="stat-icon"><Icon size={18} /></div>
                <span className="stat-card-label">{label}</span>
            </div>
            <div>
                <strong style={{ marginTop: "8px" }}>{value ?? 0}</strong>
                {sublabel && (
                    <span style={{ display: "block", fontSize: "11px", fontWeight: 600, marginTop: "2px", opacity: 0.72 }}>
                        {sublabel}
                    </span>
                )}
            </div>
        </div>
    );
}

function SegmentedGauge({ percentage, converted, total }) {
    const segments = 20;
    const filledCount = Math.round((Math.min(Math.max(percentage, 0), 100) / 100) * segments);
    const radius = 92;
    const cx = 120;
    const cy = 115;

    return (
        <div className="gauge-wrapper">
            <svg width="240" height="130" viewBox="0 0 240 130" aria-label={`Conversion rate ${percentage}%`}>
                {Array.from({ length: segments }).map((_, index) => {
                    const angle = Math.PI - (index / (segments - 1)) * Math.PI;
                    const x1 = cx + Math.cos(angle) * (radius - 18);
                    const y1 = cy - Math.sin(angle) * (radius - 18);
                    const x2 = cx + Math.cos(angle) * radius;
                    const y2 = cy - Math.sin(angle) * radius;
                    const isFilled = index < filledCount;
                    const strokeColor = isFilled
                        ? index < 6
                            ? "#ff9b3d"
                            : "#ff7b1c"
                        : "#2a2e38";

                    return (
                        <line
                            key={index}
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke={strokeColor}
                            strokeWidth="8"
                            strokeLinecap="round"
                            style={{ transition: "stroke 0.4s ease" }}
                        />
                    );
                })}
            </svg>
            <div className="gauge-center">
                <strong>{percentage}%</strong>
                <span>{converted} of {total} converted</span>
            </div>
        </div>
    );
}

function Dashboard() {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [filteredStatusStats, setFilteredStatusStats] = useState(null);
    const [recentLeads, setRecentLeads] = useState([]);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [convMode, setConvMode] = useState("all");
    const [convValue, setConvValue] = useState("");
    const [userConverted, setUserConverted] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [toast, setToast] = useState({ message: "", type: "success" });

    const loadDashboard = async () => {
        try {
            const [dashboardStats, leadResponse] = await Promise.all([
                getDashboardStats(),
                getInstitutes({ skip: 0, limit: 5 }),
            ]);
            setStats(dashboardStats);
            setRecentLeads(leadResponse.data || []);
        } catch (err) {
            setError(err.response?.data?.detail || "Dashboard data load nahi ho paya.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    useEffect(() => {
        getUserConvertedStats(convMode, convValue)
            .then((res) => setUserConverted(res.stats || []))
            .catch(() => {});
    }, [convMode, convValue]);

    useEffect(() => {
        if (!startDate && !endDate) {
            setFilteredStatusStats(null);
            return;
        }
        getDashboardStats({ start_date: startDate, end_date: endDate })
            .then((res) => setFilteredStatusStats(res.lead_status))
            .catch(() => {});
    }, [startDate, endDate]);

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this lead?")) return;
        try {
            await deleteInstitute(id);
            setToast({ message: "Lead deleted successfully.", type: "success" });
            await loadDashboard();
        } catch (err) {
            setToast({
                message: err.response?.data?.detail || "Unable to delete lead.",
                type: "error",
            });
        }
    };

    if (loading) return <div className="loading-state">Loading dashboard...</div>;
    if (error) return <div className="error-state">{error}<button type="button" className="primary-button" onClick={loadDashboard}>Retry</button></div>;
    if (!stats) return null;

    const instituteData = [
        { name: "Schools", value: stats.institute_types.schools },
        { name: "Colleges", value: stats.institute_types.colleges },
        { name: "Coaching", value: stats.institute_types.coaching },
    ];
    const priorityData = [
        { name: "High", value: stats.priority.high },
        { name: "Medium", value: stats.priority.medium },
        { name: "Low", value: stats.priority.low },
    ];
    const activeLeadStatus = filteredStatusStats || stats.lead_status;
    const statusData = Object.entries(activeLeadStatus).map(([name, value]) => ({
        name: name.replaceAll("_", " "),
        value,
    }));

    return (
        <div style={{ display: "grid", gap: "20px" }}>
            <Toast
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ message: "", type: "success" })}
            />

            <div className="page-heading" style={{ marginBottom: 0 }}>
                <div>
                    <p className="eyebrow">Overview</p>
                    <h1>Dashboard</h1>
                </div>
                <button type="button" className="primary-button" onClick={() => navigate("/leads/new")}>
                    <Plus size={18} /> Add New Lead
                </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "14px" }}>
                <StatCard icon={Users} label="Total Leads" sublabel="All discovered institutes" value={stats.total_leads} featured delayClass="stagger-1" />
                <StatCard icon={School} label="Schools" sublabel="K-12 & Boards" value={stats.institute_types.schools} delayClass="stagger-2" />
                <StatCard icon={GraduationCap} label="Colleges" sublabel="Higher Education" value={stats.institute_types.colleges} delayClass="stagger-3" />
                <StatCard icon={Building2} label="Coaching" sublabel="Test Prep & Tuition" value={stats.institute_types.coaching} delayClass="stagger-4" />
                <StatCard icon={BadgeCheck} label="Converted" sublabel="Won ERP Deals" value={stats.converted_leads} delayClass="stagger-5" />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}>
                <section className="panel chart-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div className="panel-heading"><div><p>Institute Distribution</p><h3>Lead Mix</h3></div></div>
                    <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                            <Pie data={instituteData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={90} paddingAngle={4}>
                                {instituteData.map((_, index) => <Cell key={index} fill={PIE_COLORS[index]} />)}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="gauge-legend">
                        {instituteData.map((d, i) => (
                            <span key={d.name}>
                                <i className="dot" style={{ background: PIE_COLORS[i] }} /> {d.name}: {d.value}
                            </span>
                        ))}
                    </div>
                </section>

                <section className="panel chart-card">
                    <div className="panel-heading"><div><p>Lead Priority</p><h3>Priority Breakdown</h3></div></div>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={priorityData}>
                            <XAxis dataKey="name" tickLine={false} axisLine={false} />
                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                            <Tooltip cursor={{ fill: "rgba(255,123,28,0.08)" }} />
                            <Bar dataKey="value" fill="#ff7b1c" radius={[10, 10, 4, 4]} />
                        </BarChart>
                    </ResponsiveContainer>
                </section>

                <section className="panel conversion-card">
                    <div className="panel-heading" style={{ width: "100%" }}>
                        <div><p>Performance</p><h3>Conversion Rate</h3></div>
                        <span className="pill-tag">Top Performance</span>
                    </div>
                    <SegmentedGauge
                        percentage={stats.conversion_rate}
                        converted={stats.converted_leads}
                        total={stats.total_leads}
                    />
                    <div className="gauge-legend">
                        <span><i className="dot dot-dark" /> Initial</span>
                        <span><i className="dot dot-emerald" /> Converted</span>
                        <span><i className="dot dot-mint" /> Target</span>
                    </div>
                </section>
            </div>

            <section className="panel chart-card">
                <div className="panel-heading" style={{ flexWrap: "wrap", gap: "10px" }}>
                    <div>
                        <p>Live Pipeline Stream</p>
                        <h3>Leads by Status</h3>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            title="Start Date"
                            style={{ height: "34px", padding: "0 10px", borderRadius: "999px", border: "1px solid #d5e0da", background: "#f8faf9", fontSize: "12px", fontWeight: 600 }}
                        />
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            title="End Date"
                            style={{ height: "34px", padding: "0 10px", borderRadius: "999px", border: "1px solid #d5e0da", background: "#f8faf9", fontSize: "12px", fontWeight: 600 }}
                        />
                        {(startDate || endDate) && (
                            <button
                                type="button"
                                className="text-button"
                                onClick={() => { setStartDate(""); setEndDate(""); }}
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>
                <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={statusData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="statusAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#ff7b1c" stopOpacity={0.42} />
                                <stop offset="95%" stopColor="#ff7b1c" stopOpacity={0.02} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
                        <YAxis allowDecimals={false} tick={{ fill: "#9ca3af" }} tickLine={false} axisLine={false} />
                        <Tooltip />
                        <Area
                            type="monotone"
                            dataKey="value"
                            stroke="#ff7b1c"
                            strokeWidth={3}
                            fillOpacity={1}
                            fill="url(#statusAreaGrad)"
                            dot={{ r: 5, fill: "#14161b", stroke: "#ff9b3d", strokeWidth: 2.5 }}
                            activeDot={{ r: 7, fill: "#ff7b1c", stroke: "#ffffff", strokeWidth: 2 }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </section>

            <section className="panel table-panel">
                <div className="panel-heading" style={{ flexWrap: "wrap", gap: "10px" }}>
                    <div>
                        <p>Sales Team Performance</p>
                        <h3>User Converted Leads</h3>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                        <select
                            value={convMode}
                            onChange={(e) => {
                                setConvMode(e.target.value);
                                setConvValue("");
                            }}
                            style={{ height: "36px", padding: "0 12px", borderRadius: "999px", border: "1px solid #d5e0da", background: "#f8faf9", fontSize: "12px", fontWeight: 600 }}
                        >
                            <option value="all">All Time</option>
                            <option value="day">Day Wise</option>
                            <option value="month">Month Wise</option>
                        </select>
                        {convMode === "day" && (
                            <input
                                type="date"
                                value={convValue}
                                onChange={(e) => setConvValue(e.target.value)}
                                style={{ height: "36px", padding: "0 10px", borderRadius: "999px", border: "1px solid #d5e0da", background: "#f8faf9", fontSize: "12px", fontWeight: 600 }}
                            />
                        )}
                        {convMode === "month" && (
                            <input
                                type="month"
                                value={convValue}
                                onChange={(e) => setConvValue(e.target.value)}
                                style={{ height: "36px", padding: "0 10px", borderRadius: "999px", border: "1px solid #d5e0da", background: "#f8faf9", fontSize: "12px", fontWeight: 600 }}
                            />
                        )}
                    </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "12px", marginTop: "12px" }}>
                    {userConverted.map((u) => (
                        <div
                            key={u.id}
                            style={{
                                padding: "14px 16px",
                                borderRadius: "14px",
                                background: "#1b1e24",
                                border: "1px solid rgba(255, 255, 255, 0.08)",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "10px",
                            }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <div className="avatar" style={{ width: "32px", height: "32px", fontSize: "12px" }}>
                                    {u.username?.charAt(0)?.toUpperCase() || "U"}
                                </div>
                                <strong style={{ fontSize: "14px", color: "#f5f7fa" }}>{u.username}</strong>
                            </div>
                            <span className="badge status-converted">{u.converted_count} Won</span>
                        </div>
                    ))}
                    {userConverted.length === 0 && <p style={{ color: "#64748b", margin: 0 }}>No sales users found.</p>}
                </div>
            </section>

            <div className="quick-actions" style={{ margin: 0 }}>
                <button type="button" onClick={() => navigate("/leads/new")}><Plus size={17} /> Add New Lead</button>
                <button type="button" onClick={() => navigate("/leads")}><Users size={17} /> View All Leads</button>
                <button type="button" onClick={() => navigate("/leads/high-priority")}><AlertTriangle size={17} /> High Priority</button>
            </div>

            <section className="panel table-panel">
                <div className="panel-heading">
                    <div><p>Latest activity</p><h3>Recent Leads</h3></div>
                    <button type="button" className="text-button" onClick={() => navigate("/leads")}>View all <ArrowRight size={15} /></button>
                </div>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr><th>Institute Name</th><th>Type</th><th>City</th><th>Phone</th><th>Priority</th><th>Status</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                            {recentLeads.map((lead) => (
                                <tr key={lead.id}>
                                    <td><strong>{lead.institute_name}</strong></td>
                                    <td>{lead.institute_type}</td>
                                    <td>{lead.city || "-"}</td>
                                    <td>{lead.phone || "-"}</td>
                                    <td><span className={`badge priority-${lead.lead_priority}`}>{lead.lead_priority}</span></td>
                                    <td><span className={`badge status-${lead.lead_status}`}>{lead.lead_status?.replaceAll("_", " ")}</span></td>
                                    <td>
                                        <div className="row-actions">
                                            <button type="button" onClick={() => navigate(`/leads/${lead.id}`)} title="View"><Eye size={16} /></button>
                                            <button type="button" onClick={() => navigate(`/leads/${lead.id}/edit`)} title="Edit"><Pencil size={16} /></button>
                                            <button type="button" className="danger" onClick={() => handleDelete(lead.id)} title="Delete"><Trash2 size={16} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {recentLeads.length === 0 && <tr><td colSpan="7" className="empty-cell">No leads available</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default Dashboard;
