import { useEffect, useState } from "react";
import { getDashboardStats } from "../services/dashboard";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const COLORS = ["#2563eb", "#7c3aed", "#0d9488"];

function Reports() {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        getDashboardStats().then(setStats).catch((err) => setError(err.response?.data?.detail || "Unable to load reports"));
    }, []);

    if (error) return <div className="error-state">{error}</div>;
    if (!stats) return <div className="loading-state">Loading reports...</div>;

    const types = [
        { name: "Schools", value: stats.institute_types.schools },
        { name: "Colleges", value: stats.institute_types.colleges },
        { name: "Coaching", value: stats.institute_types.coaching },
    ];
    const statuses = Object.entries(stats.lead_status).map(([name, value]) => ({
        name: name.replaceAll("_", " "),
        value,
    }));

    return (
        <div>
            <div className="page-heading"><div><p className="eyebrow">Analytics</p><h1>Reports & Analytics</h1></div></div>
            <div className="kpi-grid">
                <div className="kpi-card"><span>Total Leads</span><strong>{stats.total_leads}</strong></div>
                <div className="kpi-card"><span>Converted</span><strong>{stats.converted_leads}</strong></div>
                <div className="kpi-card"><span>Conversion Rate</span><strong>{stats.conversion_rate}%</strong></div>
                <div className="kpi-card"><span>High Priority</span><strong>{stats.priority.high}</strong></div>
            </div>
            <div className="dashboard-grid">
                <section className="panel chart-card">
                    <h3>Leads by Institute Type</h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                            <Pie data={types} dataKey="value" nameKey="name" innerRadius={65} outerRadius={100}>
                                {types.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                </section>
                <section className="panel chart-card chart-wide">
                    <h3>Leads by Status</h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={statuses}>
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Bar dataKey="value" fill="#2563eb" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </section>
            </div>
        </div>
    );
}

export default Reports;
