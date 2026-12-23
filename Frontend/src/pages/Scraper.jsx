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

function Scraper() {
    const [selectedState, setSelectedState] = useState("Uttar Pradesh");
    const [currentJob, setCurrentJob] = useState(null);
    const [history, setHistory] = useState([]);
    const [starting, setStarting] = useState(false);
    const [loading, setLoading] = useState(true);
    const [selectedJobReport, setSelectedJobReport] = useState(null);
    const [toast, setToast] = useState({ message: "", type: "success" });

    const loadData = async () => {
        try {
            const [statusRes, historyRes] = await Promise.all([
                getScraperStatus(),
                getScraperHistory(0, 15),
            ]);
            setCurrentJob(statusRes.job || null);
            setHistory(historyRes.items || []);
        } catch (err) {
            setToast({
                message: err.response?.data?.detail || "Failed to load scraper status.",
                type: "error",
            });
        } finally {
            setLoading(false);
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

            {/* Page Heading */}
            <div className="page-heading" style={{ marginBottom: 0, flexWrap: "wrap" }}>
                <div>
                    <p className="eyebrow">Automation Control Center</p>
                    <h1>Scraper Management</h1>
                </div>
                <button type="button" className="back-button" style={{ marginBottom: 0, height: "40px" }} onClick={loadData}>
                    <RefreshCw size={16} /> Refresh
                </button>
            </div>

            {/* Start Scraping Control Card */}
            <section className="panel" style={{ padding: "24px" }}>
                <div className="panel-heading" style={{ flexWrap: "wrap", gap: "10px" }}>
                    <div>
                        <p>State-Wide Discovery</p>
                        <h3>Start Automated Multi-Source Scraping</h3>
                    </div>
                    <span className="pill-tag">
                        <Globe size={14} /> OSM + Google Places
                    </span>
                </div>

                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center", marginTop: "16px" }}>
                    <select
                        value={selectedState}
                        onChange={(e) => setSelectedState(e.target.value)}
                        className="leads-select"
                        style={{ flex: "1 1 240px", maxWidth: "360px", height: "46px" }}
                    >
                        {INDIAN_STATES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                        ))}
                    </select>
                    <button
                        type="button"
                        className="primary-button"
                        style={{ height: "46px", padding: "0 24px", fontSize: "14px" }}
                        onClick={handleStart}
                        disabled={starting || isRunning}
                    >
                        <Play size={16} /> {starting ? "Starting..." : isRunning ? "Scraping Running..." : "Start Scraping"}
                    </button>
                </div>
            </section>

            {/* Current / Latest Job Summary */}
            {currentJob && (
                <section className="panel" style={{ padding: "24px" }}>
                    <div className="panel-heading" style={{ flexWrap: "wrap", gap: "10px", marginBottom: "16px" }}>
                        <div>
                            <p>Latest Job #{currentJob.job_id}</p>
                            <h3>{currentJob.state}</h3>
                        </div>
                        <span
                            className={`badge ${
                                currentJob.status === "completed"
                                    ? "status-converted"
                                    : currentJob.status === "failed"
                                    ? "status-not_interested"
                                    : "status-new"
                            }`}
                            style={{ gap: "6px", padding: "6px 14px", fontSize: "12px" }}
                        >
                            {currentJob.status === "completed" ? (
                                <CheckCircle2 size={14} />
                            ) : currentJob.status === "failed" ? (
                                <AlertCircle size={14} />
                            ) : (
                                <Clock size={14} />
                            )}
                            {currentJob.status.toUpperCase()}
                        </span>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "14px" }}>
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
                        <div style={{ marginTop: "20px", display: "grid", gap: "10px" }}>
                            <p style={{ margin: 0, fontSize: "11px", fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                                Source Breakdown
                            </p>
                            {Object.entries(currentJob.source_results).map(([src, info]) => (
                                <div
                                    key={src}
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        flexWrap: "wrap",
                                        gap: "8px",
                                        padding: "12px 16px",
                                        borderRadius: "14px",
                                        background: "#f8faf9",
                                        border: "1px solid #e2e8e4",
                                        fontSize: "13px",
                                    }}
                                >
                                    <strong style={{ textTransform: "uppercase", color: "#0f172a" }}>{src}</strong>
                                    {info.status === "completed" ? (
                                        <span style={{ color: "#15803d", fontWeight: 700 }}>
                                            Discovered: {info.discovered ?? info.total_discovered ?? 0} &nbsp;|&nbsp; New: {info.new_leads ?? 0} &nbsp;|&nbsp; Dup: {info.duplicate_leads ?? 0}
                                        </span>
                                    ) : (
                                        <span style={{ color: "#b91c1c", fontWeight: 600 }}>{info.error || "Failed"}</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* Scraper History Table */}
            <section className="panel table-panel">
                <div className="panel-heading">
                    <div>
                        <p>Execution Logs</p>
                        <h3>Scraper History</h3>
                    </div>
                    <Database size={18} color="#16a34a" />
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
                                            {job.status}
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
                        background: "rgba(4, 24, 12, 0.55)",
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
                                style={{ border: 0, background: "#f1f5f9", borderRadius: "10px", padding: "8px", display: "grid", placeItems: "center" }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {selectedJobReport.error_message && (
                            <div className="error-message">{selectedJobReport.error_message}</div>
                        )}

                        <div style={{ display: "grid", gap: "10px" }}>
                            {selectedJobReport.source_results ? Object.entries(selectedJobReport.source_results).map(([src, info]) => (
                                <div key={src} style={{ padding: "14px 16px", borderRadius: "14px", background: "#f8faf9", border: "1px solid #e2e8e4", fontSize: "13px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, alignItems: "center" }}>
                                        <span style={{ textTransform: "uppercase", color: "#0f172a" }}>{src}</span>
                                        <span className={`badge ${info.status === "completed" ? "status-converted" : "status-not_interested"}`}>{info.status}</span>
                                    </div>
                                    {info.status === "completed" ? (
                                        <div style={{ marginTop: "8px", color: "#475569" }}>
                                            Discovered: {info.total_discovered ?? 0} | New: {info.new_leads ?? 0} | Duplicates: {info.duplicate_leads ?? 0} | Failed/Rejected: {info.failed_records ?? 0}
                                            {info.rejection_reasons && (
                                                <div style={{ marginTop: "6px", fontSize: "12px", color: "#b91c1c", fontWeight: 600 }}>
                                                    Reasons → Missing Phone: {info.rejection_reasons.missing_phone ?? 0}, Invalid/Incomplete: {info.rejection_reasons.invalid_or_incomplete ?? 0}, DB Error: {info.rejection_reasons.db_error ?? 0}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div style={{ marginTop: "6px", color: "#b91c1c", fontWeight: 600 }}>{info.error}</div>
                                    )}
                                </div>
                            )) : <p style={{ color: "#64748b", margin: 0 }}>No source breakdown available for this job.</p>}
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}

export default Scraper;
