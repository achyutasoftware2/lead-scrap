import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RefreshCw, Database, CheckCircle2, AlertCircle, Clock, X, Download } from "lucide-react";
import { exportScraperHistory, getScraperHistoryTable, getScraperJobDetails, getScraperStatus, startScraping } from "../services/scraper";
import { createDataTableButtons, escapeHtml } from "../components/dataTableUtils";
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
    const [starting, setStarting] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [loading, setLoading] = useState(true);
    const [selectedJobReport, setSelectedJobReport] = useState(null);
    const [toast, setToast] = useState({ message: "", type: "success" });
    const tableElement = useRef(null);
    const dataTable = useRef(null);

    const loadData = async () => {
        try {
            const statusRes = await getScraperStatus();
            setCurrentJob(statusRes.job || null);
            dataTable.current?.ajax.reload(null, false);
        } catch (err) {
            setToast({
                message: err.response?.data?.detail || "Failed to load scraper status.",
                type: "error",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleViewReport = useCallback(async (jobId) => {
        try {
            const details = await getScraperJobDetails(jobId);
            setSelectedJobReport(details);
        } catch (err) {
            setToast({
                message: err.response?.data?.detail || "Could not load job report.",
                type: "error",
            });
        }
    }, []);

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (loading) return undefined;

        const element = tableElement.current;
        if (!element) return undefined;
        if (!window.DataTable) {
            setToast({
                message: "DataTables could not load. Check your internet connection and refresh.",
                type: "error",
            });
            return undefined;
        }

        const table = new window.DataTable(element, {
            processing: true,
            serverSide: true,
            layout: {
                topStart: {
                    buttons: createDataTableButtons([0, 1, 2, 3, 4, 5, 6], "Excel (Page)"),
                },
                topEnd: "search",
                bottomStart: "info",
                bottomEnd: "paging",
            },
            searchDelay: 350,
            pageLength: 10,
            lengthChange: false,
            order: [[0, "desc"]],
            ajax: (request, callback) => {
                getScraperHistoryTable(request)
                    .then(callback)
                    .catch((err) => {
                        setToast({
                            message: err.response?.data?.detail || "Failed to load scraper history.",
                            type: "error",
                        });
                        callback({
                            draw: request.draw,
                            recordsTotal: 0,
                            recordsFiltered: 0,
                            data: [],
                        });
                    });
            },
            columns: [
                {
                    data: "job_id",
                    render: (value, type) => type === "display" ? `<strong>#${escapeHtml(value)}</strong>` : value,
                },
                {
                    data: "state",
                    render: (value, type) => type === "display" ? escapeHtml(value) : value,
                },
                {
                    data: "status",
                    render: (value, type) => {
                        if (type !== "display") return value;
                        const badgeClass = value === "completed" ? "converted" : value === "failed" ? "not_interested" : "new";
                        return `<span class="badge status-${badgeClass}">${escapeHtml(value)}</span>`;
                    },
                },
                { data: "total_discovered" },
                { data: "new_leads" },
                { data: "duplicate_leads" },
                { data: "failed_records" },
                {
                    data: null,
                    orderable: false,
                    searchable: false,
                    render: (_value, _type, row) => `<button type="button" class="text-button scraper-report-button" data-job-id="${escapeHtml(row.job_id)}" title="View Report">View</button>`,
                },
            ],
            language: {
                emptyTable: "No scraping jobs run yet.",
                processing: "Loading scraper history...",
            },
        });
        dataTable.current = table;

        const handleTableClick = (event) => {
            const button = event.target.closest("[data-job-id]");
            if (button && element.contains(button)) {
                handleViewReport(Number(button.dataset.jobId));
            }
        };
        element.addEventListener("click", handleTableClick);

        return () => {
            element.removeEventListener("click", handleTableClick);
            table.destroy();
            dataTable.current = null;
        };
    }, [handleViewReport, loading]);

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

    const handleExportHistory = async () => {
        setExporting(true);
        try {
            const file = await exportScraperHistory();
            const downloadUrl = window.URL.createObjectURL(file);
            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download = "scraper-history.xlsx";
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
        } catch (err) {
            setToast({
                message: err.response?.data?.detail || "Could not export scraper history.",
                type: "error",
            });
        } finally {
            setExporting(false);
        }
    };

    if (loading) return <div className="loading-state">Loading Scraper Management...</div>;

    return (
        <div>
            <Toast
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ message: "", type: "success" })}
            />

            <div className="page-heading">
                <div>
                    <p className="eyebrow">Automation Control Center</p>
                    <h1>Scraper Management</h1>
                </div>
                <button type="button" className="back-button" onClick={loadData}>
                    <RefreshCw size={16} /> Refresh
                </button>
            </div>

            <section className="panel" style={{ padding: "22px", marginBottom: "20px" }}>
                <div className="panel-heading">
                    <div>
                        <p>State-Wide Discovery</p>
                        <h3>Start Automated Multi-Source Scraping</h3>
                    </div>
                </div>
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center", marginTop: "12px" }}>
                    <select
                        value={selectedState}
                        onChange={(e) => setSelectedState(e.target.value)}
                        style={{ height: "42px", padding: "0 14px", borderRadius: "12px", border: "1px solid #d5e0da", minWidth: "240px" }}
                    >
                        {INDIAN_STATES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                        ))}
                    </select>
                    <button
                        type="button"
                        className="primary-button"
                        onClick={handleStart}
                        disabled={starting || (currentJob && ["pending", "running"].includes(currentJob.status))}
                    >
                        <Play size={16} /> {starting ? "Starting..." : "Start Scraping"}
                    </button>
                </div>
            </section>

            {currentJob && (
                <section className="panel" style={{ padding: "22px", marginBottom: "20px" }}>
                    <div className="panel-heading">
                        <div>
                            <p>Current / Latest Job #{currentJob.job_id}</p>
                            <h3>{currentJob.state} — {currentJob.status.toUpperCase()}</h3>
                        </div>
                        <span className="pill-tag">
                            {currentJob.status === "completed" ? <CheckCircle2 size={15} /> : currentJob.status === "failed" ? <AlertCircle size={15} /> : <Clock size={15} />}
                            {currentJob.status}
                        </span>
                    </div>

                    <div className="kpi-grid" style={{ marginTop: "14px", marginBottom: 0 }}>
                        <div className="kpi-card"><span>Total Discovered</span><strong>{currentJob.total_discovered}</strong></div>
                        <div className="kpi-card"><span>New Leads Saved</span><strong>{currentJob.new_leads}</strong></div>
                        <div className="kpi-card"><span>Duplicates / Updated</span><strong>{currentJob.duplicate_leads + currentJob.updated_leads}</strong></div>
                        <div className="kpi-card"><span>Failed / Rejected</span><strong>{currentJob.failed_records}</strong></div>
                    </div>

                    {currentJob.source_results && (
                        <div style={{ marginTop: "18px", display: "grid", gap: "8px" }}>
                            <p style={{ margin: 0, fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Source Breakdown</p>
                            {Object.entries(currentJob.source_results).map(([src, info]) => (
                                <div key={src} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderRadius: "12px", background: "#f8faf9", fontSize: "13px" }}>
                                    <strong style={{ textTransform: "uppercase" }}>{src}</strong>
                                    {info.status === "completed" ? (
                                        <span style={{ color: "#15803d", fontWeight: 600 }}>
                                            Discovered: {info.discovered ?? info.total_discovered ?? 0} | New: {info.new_leads ?? 0} | Dup: {info.duplicate_leads ?? 0}
                                        </span>
                                    ) : (
                                        <span style={{ color: "#b91c1c", fontWeight: 500 }}>{info.error || "Failed"}</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            <section className="panel table-panel">
                <div className="panel-heading">
                    <div>
                        <p>Execution Logs</p>
                        <h3>Scraper History</h3>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <button
                            type="button"
                            className="back-button export-button"
                            onClick={handleExportHistory}
                            disabled={exporting}
                        >
                            <Download size={16} /> {exporting ? "Exporting..." : "Export Excel"}
                        </button>
                        <Database size={18} />
                    </div>
                </div>
                <div className="table-wrapper data-table-wrapper">
                    <table ref={tableElement} className="data-table">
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
                    </table>
                </div>
            </section>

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
                        style={{ padding: "24px", width: "min(640px, 100%)", maxHeight: "85vh", overflowY: "auto" }}
                    >
                        <div className="panel-heading">
                            <div>
                                <p>Detailed Job Report</p>
                                <h3>Job #{selectedJobReport.job_id} — {selectedJobReport.state}</h3>
                            </div>
                            <button type="button" onClick={() => setSelectedJobReport(null)} style={{ border: 0, background: "#f1f5f9", borderRadius: "10px", padding: "8px", display: "grid", placeItems: "center" }}>
                                <X size={18} />
                            </button>
                        </div>

                        {selectedJobReport.error_message && (
                            <div className="error-message">{selectedJobReport.error_message}</div>
                        )}

                        <div style={{ display: "grid", gap: "10px", marginTop: "12px" }}>
                            {selectedJobReport.source_results ? Object.entries(selectedJobReport.source_results).map(([src, info]) => (
                                <div key={src} style={{ padding: "12px 14px", borderRadius: "12px", background: "#f8faf9", fontSize: "13px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                                        <span style={{ textTransform: "uppercase" }}>{src}</span>
                                        <span>{info.status}</span>
                                    </div>
                                    {info.status === "completed" ? (
                                        <div style={{ marginTop: "6px", color: "#475569" }}>
                                            Discovered: {info.total_discovered ?? 0} | New: {info.new_leads ?? 0} | Duplicates: {info.duplicate_leads ?? 0} | Failed/Rejected: {info.failed_records ?? 0}
                                            {info.rejection_reasons && (
                                                <div style={{ marginTop: "4px", fontSize: "12px", color: "#b91c1c" }}>
                                                    Reasons → Missing Phone: {info.rejection_reasons.missing_phone ?? 0}, Invalid/Incomplete: {info.rejection_reasons.invalid_or_incomplete ?? 0}, DB Error: {info.rejection_reasons.db_error ?? 0}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div style={{ marginTop: "6px", color: "#b91c1c" }}>{info.error}</div>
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
