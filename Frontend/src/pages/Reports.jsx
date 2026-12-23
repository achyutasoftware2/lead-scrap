import { useEffect, useState } from "react";
import {
    Users,
    BadgeCheck,
    TrendingUp,
    AlertTriangle,
    Printer,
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

const PIE_COLORS = ["#ff7b1c", "#ff9b3d", "#334155"];

function Reports() {
    const [stats, setStats] = useState(null);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        getDashboardStats({ start_date: startDate, end_date: endDate })
            .then(setStats)
            .catch((err) => setError(err.response?.data?.detail || "Unable to load reports"));
    }, [startDate, endDate]);

    if (error) return <div className="error-state">{error}</div>;
    if (!stats) return <div className="loading-state">Loading reports...</div>;

    const types = [
        { name: "Schools", value: stats.institute_types.schools },
        { name: "Colleges", value: stats.institute_types.colleges },
        { name: "Coaching", value: stats.institute_types.coaching },
    ];
    const priorities = [
        { name: "High", value: stats.priority.high },
        { name: "Medium", value: stats.priority.medium },
        { name: "Low", value: stats.priority.low },
    ];
    const statuses = Object.entries(stats.lead_status).map(([name, value]) => ({
        name: name.replaceAll("_", " "),
        value,
    }));

    return (
        <div style={{ display: "grid", gap: "20px" }}>
            <div className="page-heading" style={{ marginBottom: 0, flexWrap: "wrap" }}>
                <div>
                    <p className="eyebrow">Analytics & Insights</p>
                    <h1>Reports & Analytics</h1>
                </div>
                <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        title="Start Date"
                        style={{ height: "40px", padding: "0 12px", borderRadius: "999px", border: 0, background: "#ffffff", fontSize: "13px", fontWeight: 600 }}
                    />
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        title="End Date"
                        style={{ height: "40px", padding: "0 12px", borderRadius: "999px", border: 0, background: "#ffffff", fontSize: "13px", fontWeight: 600 }}
                    />
                    {(startDate || endDate) && (
                        <button
                            type="button"
                            className="back-button"
                            style={{ marginBottom: 0, height: "40px" }}
                            onClick={() => { setStartDate(""); setEndDate(""); }}
                        >
                            Clear
                        </button>
                    )}
                    <button type="button" className="primary-button" onClick={() => window.print()}>
                        <Printer size={16} /> Print Report
                    </button>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px" }}>
                <div className="stat-card featured-lime">
                    <div className="stat-card-top">
                        <div className="stat-icon"><Users size={18} /></div>
                        <span className="stat-card-label">Total Leads</span>
                    </div>
                    <strong>{stats.total_leads}</strong>
                </div>
                <div className="stat-card">
                    <div className="stat-card-top">
                        <div className="stat-icon"><BadgeCheck size={18} /></div>
                        <span className="stat-card-label">Converted</span>
                    </div>
                    <strong>{stats.converted_leads}</strong>
                </div>
                <div className="stat-card">
                    <div className="stat-card-top">
                        <div className="stat-icon"><TrendingUp size={18} /></div>
                        <span className="stat-card-label">Conversion Rate</span>
                    </div>
                    <strong>{stats.conversion_rate}%</strong>
                </div>
                <div className="stat-card">
                    <div className="stat-card-top">
                        <div className="stat-icon"><AlertTriangle size={18} /></div>
                        <span className="stat-card-label">High Priority</span>
                    </div>
                    <strong>{stats.priority.high}</strong>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "18px" }}>
                <section className="panel chart-card">
                    <div className="panel-heading">
                        <div>
                            <p>Distribution</p>
                            <h3>Leads by Institute Type</h3>
                        </div>
                    </div>
                    <ResponsiveContainer width="100%" height={240}>
                        <PieChart>
                            <Pie data={types} dataKey="value" nameKey="name" innerRadius={60} outerRadius={92} paddingAngle={4}>
                                {types.map((_, index) => <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="gauge-legend" style={{ marginTop: "8px" }}>
                        {types.map((t, i) => (
                            <span key={t.name}>
                                <i className="dot" style={{ background: PIE_COLORS[i] }} /> {t.name}: {t.value}
                            </span>
                        ))}
                    </div>
                </section>

                <section className="panel chart-card">
                    <div className="panel-heading">
                        <div>
                            <p>Urgency</p>
                            <h3>Priority Breakdown</h3>
                        </div>
                    </div>
                    <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={priorities}>
                            <XAxis dataKey="name" tickLine={false} axisLine={false} />
                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                            <Tooltip cursor={{ fill: "rgba(255,123,28,0.08)" }} />
                            <Bar dataKey="value" fill="#ff7b1c" radius={[10, 10, 4, 4]} />
                        </BarChart>
                    </ResponsiveContainer>
                </section>
            </div>

            <section className="panel chart-card">
                <div className="panel-heading">
                    <div>
                        <p>Pipeline Performance</p>
                        <h3>Leads by Status</h3>
                    </div>
                    <span className="pill-tag">Total: {stats.total_leads}</span>
                </div>
                <ResponsiveContainer width="100%" height={270}>
                    <AreaChart data={statuses} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="reportsAreaGrad" x1="0" y1="0" x2="0" y2="1">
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
                            fill="url(#reportsAreaGrad)"
                            dot={{ r: 5, fill: "#14161b", stroke: "#ff9b3d", strokeWidth: 2.5 }}
                            activeDot={{ r: 7, fill: "#ff7b1c", stroke: "#ffffff", strokeWidth: 2 }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </section>
        </div>
    );
}

export default Reports;
