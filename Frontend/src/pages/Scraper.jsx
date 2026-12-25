import { useEffect, useState } from "react";
import {
    Play,
    RefreshCw,
    Database,
    CheckCircle2,
    AlertCircle,
    Clock,
    Eye,
    X,
    Search,
    Sparkles,
    Copy,
    AlertTriangle,
    Globe,
    MapPin,
    Zap,
} from "lucide-react";
import { getScraperHistory, getScraperJobDetails, getScraperStatus, startScraping } from "../services/scraper";
import Toast from "../components/Toast";

const INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
    "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan",
    "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
    "Uttarakhand", "West Bengal", "Chandigarh", "Jammu and Kashmir", "Ladakh",
    "Puducherry",
];

const QUICK_STATES = ["Uttar Pradesh", "Delhi", "Maharashtra", "Bihar", "Rajasthan", "Madhya Pradesh"];

function Scraper() {
    const [selectedState, setSelectedState] = useState("Uttar Pradesh");
    const [currentJob, setCurrentJob] = useState(null);
    const [history, setHistory] = useState([]);
    const [starting, setStarting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [selectedJobReport, setSelectedJobReport] = useState(null);
    const [toast, setToast] = useState({ message: "", type: "success" });

    const loadData = async (showToast = false) => {
        if (showToast) setRefreshing(true);
        try {
            const [statusRes, historyRes] = await Promise.all([
                getScraperStatus(),
                getScraperHistory(0, 15),
            ]);
            setCurrentJob(statusRes.job || null);
            setHistory(historyRes.items || []);
            if (showToast) {
                setToast({ message: "Scraper status refreshed!", type: "success" });
            }
        } catch (err) {
            setToast({
                message: err.response?.data?.detail || "Failed to load scraper status.",
                type: "error",
            });
        } finally {
            setLoading(false);
            if (showToast) setRefreshing(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (!currentJob || !["pending", "running"].includes(currentJob.status)) {
            return;
        }
        const timer = setInterval(loadData, 2500);
        return () => clearInterval(timer);
    }, [currentJob]);

    const handleStart = async () => {
        if (!selectedState) return;
        setStarting(true);
        try {
            const res = await startScraping(selectedState);
            setToast({ message: res.message || "Scraping started!", type: "success" });
            await loadData();
        } catch (err) {
            setToast({
                message: err.response?.data?.detail || "Could not start scraping.",
                type: "error",
            });
        } finally {
            setStarting(false);
        }
    };

    const handleViewReport = async (jobId) => {
        try {
            const details = await getScraperJobDetails(jobId);
            setSelectedJobReport(details);
        } catch (err) {
            setToast({
                message: err.response?.data?.detail || "Could not load job report.",
                type: "error",
            });
        }
    };

    if (loading) return <div className="loading-state">Loading Scraper Management...</div>;

    const isRunning = currentJob && ["pending", "running"].includes(currentJob.status);

    return (
        <div style={{ display: "grid", gap: "20px" }}>
            <Toast
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ message: "", type: "success" })}
            />

            {/* Header */}
            <div className="page-heading" style={{ marginBottom: 0, flexWrap: "wrap" }}>
                <div>
                    <p className="eyebrow">Automation Command Center</p>
                    <h1>Scraper Management</h1>
                </div>
                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <span className="pill-tag" style={{ gap: "6px" }}>
                        <Zap size={14} /> {isRunning ? "Job Running" : "Ready"}
                    </span>
                    <button
                        type="button"
                        className="back-button"
                        style={{ marginBottom: 0, height: "40px" }}
                        onClick={() => loadData(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw size={15} /> {refreshing ? "Refreshing..." : "Refresh"}
                    </button>
                </div>
            </div>

            {/* Hero Command Panel */}
            <section
                className="panel"
                style={{
                    padding: "26px",
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: "24px",
                    alignItems: "center",
                }}
            >
                <div style={{ display: "grid", gap: "14px" }}>
                    <div>
                        <p style={{ margin: 0, fontSize: "11px", fontWeight: 800, color: "#ff7b1c", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                            Step 1 • Choose Location
                        </p>
                        <h3 style={{ margin: "4px 0 0", fontSize: "20px", fontWeight: 800 }}>
                            Target Indian State
                        </h3>
                    </div>

                    <div style={{ position: "relative", maxWidth: "380px" }}>
                        <MapPin size={16} color="#ff7b1c" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                        <select
                            value={selectedState}
                            onChange={(e) => setSelectedState(e.target.value)}
                            className="leads-select"
                            style={{ paddingLeft: "40px", paddingRight: "32px", height: "46px", width: "100%" }}
                        >
                            {INDIAN_STATES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                            ))}
                        </select>
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {QUICK_STATES.map((st) => (
                            <button
                                key={st}
                                type="button"
                                onClick={() => setSelectedState(st)}
                                style={{
                                    height: "30px",
                                    padding: "0 12px",
                                    borderRadius: "999px",
                                    border: selectedState === st ? "1px solid #ff7b1c" : "1px solid var(--border-soft)",
                                    background: selectedState === st ? "rgba(255, 123, 28, 0.16)" : "var(--surface-soft)",
                                    color: selectedState === st ? "#e05f00" : "var(--ink-600)",
                                    fontSize: "12px",
                                    fontWeight: 700,
                                }}
                            >
                                {st}
                            </button>
                        ))}
                    </div>
                </div>

                <div
                    style={{
                        padding: "20px",
                        borderRadius: "16px",
                        background: "var(--surface-soft)",
                        border: "1px solid var(--border-soft)",
                        display: "grid",
                        gap: "12px",
                    }}
                >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--ink-600)", textTransform: "uppercase" }}>
                            Active Live Sources
                        </span>
                        <span className="pill-tag" style={{ fontSize: "11px" }}>
                            <Globe size={12} /> 2 Connected
                        </span>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", fontSize: "12px", fontWeight: 700 }}>
                        <span className="badge status-converted">OSM Nominatim</span>
                        <span className="badge status-converted">Google Places API</span>
                    </div>
                    <button
                        type="button"
                        className="primary-button"
                        style={{ height: "48px", width: "100%", fontSize: "14px", marginTop: "4px" }}
                        onClick={handleStart}
                        disabled={starting || isRunning}
                    >
                        <Play size={17} /> {starting ? "Launching Job..." : isRunning ? "Scraping in Progress..." : `Start Scraping — ${selectedState}`}
                    </button>
                </div>
            </section>

            {/* Latest Job KPIs & Visual Source Cards */}
            {currentJob && (
                <div style={{ display: "grid", gap: "18px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: "14px" }}>
                        <div className="stat-card featured-lime">
                            <div className="stat-card-top">
                                <div className="stat-icon"><Search size={18} /></div>
                                <span className="stat-card-label">Total Discovered</span>
                            </div>
                            <strong>{currentJob.total_discovered}</strong>
                        </div>
                        <div className="stat-card">
                            <div className="stat-card-top">
                                <div className="stat-icon"><Sparkles size={18} /></div>
                                <span className="stat-card-label">New Leads Saved</span>
                            </div>
                            <strong>{currentJob.new_leads}</strong>
                        </div>
                        <div className="stat-card">
                            <div className="stat-card-top">
                                <div className="stat-icon"><Copy size={18} /></div>
                                <span className="stat-card-label">Duplicates / Updated</span>
                            </div>
                            <strong>{currentJob.duplicate_leads + currentJob.updated_leads}</strong>
                        </div>
                        <div className="stat-card">
                            <div className="stat-card-top">
                                <div className="stat-icon"><AlertTriangle size={18} /></div>
                                <span className="stat-card-label">Failed / Rejected</span>
                            </div>
                            <strong>{currentJob.failed_records}</strong>
                        </div>
                    </div>

                    {currentJob.source_results && (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "14px" }}>
                            {Object.entries(currentJob.source_results).map(([src, info]) => {
                                const disc = info.discovered ?? info.total_discovered ?? 0;
                                const saved = info.new_leads ?? 0;
                                const pct = disc > 0 ? Math.round((saved / disc) * 100) : 0;
                                return (
                                    <div key={src} className="panel" style={{ padding: "20px", display: "grid", gap: "12px" }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <strong style={{ textTransform: "uppercase", fontSize: "14px" }}>{src.replaceAll("_", " ")}</strong>
                                            <span
                                                className={`badge ${
                                                    info.status === "completed" ? "status-converted" : "status-not_interested"
                                                }`}
                                                style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}
                                            >
                                                {info.status === "completed" ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />} {info.status}
                                            </span>
                                        </div>

                                        {info.status === "completed" ? (
                                            <>
                                                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 700, color: "var(--ink-600)" }}>
                                                    <span>Discovered: {disc}</span>
                                                    <span>Saved: {saved}</span>
                                                    <span>Dup: {info.duplicate_leads ?? 0}</span>
                                                </div>
                                                <div className="progress-track" style={{ margin: 0 }}>
                                                    <div style={{ width: `${pct}%`, background: "linear-gradient(90deg, #ff7b1c, #ff9b3d)" }} />
                                                </div>
                                                <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--ink-500)" }}>
                                                    {pct}% conversion to saved phone-verified leads
                                                </span>
                                            </>
                                        ) : (
                                            <span style={{ fontSize: "12px", color: "#dc2626", fontWeight: 600 }}>{info.error || "Source failed"}</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Scraper History Table */}
            <section className="panel table-panel">
                <div className="panel-heading">
                    <div>
                        <p>Execution Logs</p>
                        <h3>Scraper History</h3>
                    </div>
                    <Database size={18} color="#ff7b1c" />
                </div>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Job ID</th>
                                <th>State</th>
                                <th>Status</th>
                                <th>Discovered</th>
                                <th>New Leads</th>
                                <th>Duplicates</th>
                                <th>Failed</th>
                                <th>Report</th>
                            </tr>
                        </thead>
                        <tbody>
                            {history.map((job) => (
                                <tr key={job.job_id}>
                                    <td><strong>#{job.job_id}</strong></td>
                                    <td>{job.state}</td>
                                    <td>
                                        <span
                                            className={`badge status-${
                                                job.status === "completed"
                                                    ? "converted"
                                                    : job.status === "failed"
                                                    ? "not_interested"
                                                    : "new"
                                            }`}
                                        >
                                            {job.status === "running" && <Clock size={12} />} {job.status}
                                        </span>
                                    </td>
                                    <td>{job.total_discovered}</td>
                                    <td><strong>{job.new_leads}</strong></td>
                                    <td>{job.duplicate_leads}</td>
                                    <td>{job.failed_records}</td>
                                    <td>
                                        <div className="row-actions">
                                            <button type="button" onClick={() => handleViewReport(job.job_id)} title="View Report">
                                                <Eye size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {history.length === 0 && (
                                <tr><td colSpan="8" className="empty-cell">No scraping jobs run yet.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Detailed Job Report Modal */}
            {selectedJobReport && (
                <div
                    onClick={() => setSelectedJobReport(null)}
                    style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 60,
                        background: "rgba(0, 0, 0, 0.55)",
                        backdropFilter: "blur(4px)",
                        display: "grid",
                        placeItems: "center",
                        padding: "20px",
                    }}
                >
                    <section
                        className="panel"
                        onClick={(e) => e.stopPropagation()}
                        style={{ padding: "26px", width: "min(640px, 100%)", maxHeight: "85vh", overflowY: "auto" }}
                    >
                        <div className="panel-heading" style={{ marginBottom: "16px" }}>
                            <div>
                                <p>Detailed Job Report</p>
                                <h3>Job #{selectedJobReport.job_id} — {selectedJobReport.state}</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedJobReport(null)}
                                className="icon-button"
                                style={{ width: "36px", height: "36px", borderRadius: "10px" }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {selectedJobReport.error_message && (
                            <div className="error-message">{selectedJobReport.error_message}</div>
                        )}

                        <div style={{ display: "grid", gap: "10px" }}>
                            {selectedJobReport.source_results ? Object.entries(selectedJobReport.source_results).map(([src, info]) => (
                                <div key={src} style={{ padding: "14px 16px", borderRadius: "14px", background: "var(--surface-soft)", border: "1px solid var(--border-soft)", fontSize: "13px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, alignItems: "center" }}>
                                        <span style={{ textTransform: "uppercase", color: "var(--ink-950)" }}>{src}</span>
                                        <span className={`badge ${info.status === "completed" ? "status-converted" : "status-not_interested"}`}>{info.status}</span>
                                    </div>
                                    {info.status === "completed" ? (
                                        <div style={{ marginTop: "8px", color: "var(--ink-600)" }}>
                                            Discovered: {info.total_discovered ?? 0} | New: {info.new_leads ?? 0} | Duplicates: {info.duplicate_leads ?? 0} | Failed/Rejected: {info.failed_records ?? 0}
                                            {info.rejection_reasons && (
                                                <div style={{ marginTop: "6px", fontSize: "12px", color: "#dc2626", fontWeight: 600 }}>
                                                    Reasons → Missing Phone: {info.rejection_reasons.missing_phone ?? 0}, Invalid/Incomplete: {info.rejection_reasons.invalid_or_incomplete ?? 0}, DB Error: {info.rejection_reasons.db_error ?? 0}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div style={{ marginTop: "6px", color: "#dc2626", fontWeight: 600 }}>{info.error}</div>
                                    )}
                                </div>
                            )) : <p style={{ color: "var(--ink-500)", margin: 0 }}>No source breakdown available for this job.</p>}
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}

export default Scraper;
