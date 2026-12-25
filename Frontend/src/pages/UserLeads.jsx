import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Phone, MapPin, Users, BadgeCheck, Clock3, Sparkles, Calendar, X, Eye, Globe } from "lucide-react";
import { getMyLeads, updateLeadStatus } from "../services/users";
import Toast from "../components/Toast";

const STATUS_OPTIONS = [
    { value: "new", label: "New" },
    { value: "contacted", label: "Contacted" },
    { value: "interested", label: "Interested" },
    { value: "follow_up", label: "Follow-up" },
    { value: "converted", label: "Converted" },
    { value: "not_interested", label: "Not Interested" },
];

function UserLeads() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [leads, setLeads] = useState([]);
    const statusFilter = searchParams.get("status") || "all";
    const setStatusFilter = (val) => {
        if (val === "all") setSearchParams({});
        else setSearchParams({ status: val });
    };
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ message: "", type: "success" });
    const [followupLead, setFollowupLead] = useState(null);
    const [viewLead, setViewLead] = useState(null);
    const [followupDateFilter, setFollowupDateFilter] = useState(() => new Date().toISOString().slice(0, 10));
    const [showAllFollowups, setShowAllFollowups] = useState(false);
    const [followupForm, setFollowupForm] = useState({
        followup_type: "Call",
        followup_at: "",
        note: "",
    });
    const [savingFollowup, setSavingFollowup] = useState(false);

    const loadLeads = async () => {
        try {
            const res = await getMyLeads();
            setLeads(res.data || []);
        } catch (err) {
            setToast({ message: err.response?.data?.detail || "Failed to load leads.", type: "error" });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLeads();
    }, []);

    const handleStatusChange = async (id, newStatus) => {
        if (newStatus === "follow_up") {
            const target = leads.find((l) => l.id === id);
            if (target) {
                setFollowupLead(target);
                setFollowupForm({ followup_type: "Call", followup_at: "", note: "" });
                return;
            }
        }
        try {
            await updateLeadStatus(id, newStatus);
            setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, lead_status: newStatus } : l)));
            setToast({ message: "Lead status updated!", type: "success" });
        } catch (err) {
            setToast({ message: err.response?.data?.detail || "Update failed.", type: "error" });
        }
    };

    const handleScheduleFollowup = async (e) => {
        e.preventDefault();
        if (!followupLead) return;
        setSavingFollowup(true);
        try {
            await updateLeadStatus(followupLead.id, "follow_up", followupForm);
            const noteText = [
                followupForm.followup_type ? `Type: ${followupForm.followup_type}` : "",
                followupForm.followup_at ? `At: ${followupForm.followup_at}` : "",
                followupForm.note || "",
            ].filter(Boolean).join(" | ");
            setLeads((prev) => prev.map((l) => (l.id === followupLead.id ? { ...l, lead_status: "follow_up", latest_followup: noteText } : l)));
            setToast({ message: `Follow-up scheduled for ${followupLead.institute_name}!`, type: "success" });
            setFollowupLead(null);
        } catch (err) {
            setToast({ message: err.response?.data?.detail || "Failed to schedule follow-up.", type: "error" });
        } finally {
            setSavingFollowup(false);
        }
    };

    if (loading) return <div className="loading-state">Loading your assigned leads...</div>;

    const totalCount = leads.length;
    const newCount = leads.filter((l) => l.lead_status === "new").length;
    const activeCount = leads.filter((l) => ["interested", "follow_up", "contacted"].includes(l.lead_status)).length;
    const convertedCount = leads.filter((l) => l.lead_status === "converted").length;

    const extractFollowupDate = (note) => {
        if (!note) return "";
        const match = note.match(/At:\s*(\d{4}-\d{2}-\d{2})/);
        return match ? match[1] : "";
    };

    const todayStr = new Date().toISOString().slice(0, 10);

    const filteredLeads = statusFilter === "all"
        ? leads.filter((l) => l.lead_status === "new")
        : statusFilter === "follow_up" && !showAllFollowups
        ? leads.filter((l) => {
              if (l.lead_status !== "follow_up") return false;
              const fDate = extractFollowupDate(l.latest_followup);
              return fDate === followupDateFilter;
          })
        : leads.filter((l) => l.lead_status === statusFilter);

    return (
        <div style={{ display: "grid", gap: "20px" }}>
            <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: "", type: "success" })} />

            <div className="page-heading" style={{ marginBottom: 0, flexWrap: "wrap" }}>
                <div>
                    <p className="eyebrow">Sales Executive Panel</p>
                    <h1>My Assigned Leads</h1>
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                    {statusFilter === "follow_up" && (
                        <>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowAllFollowups(false);
                                    setFollowupDateFilter(todayStr);
                                }}
                                style={{
                                    height: "40px",
                                    padding: "0 14px",
                                    borderRadius: "999px",
                                    border: "1px solid #cbd5e1",
                                    background: !showAllFollowups && followupDateFilter === todayStr ? "#ff7b1c" : "#ffffff",
                                    color: !showAllFollowups && followupDateFilter === todayStr ? "#ffffff" : "#0f172a",
                                    fontWeight: 700,
                                    fontSize: "12px",
                                }}
                            >
                                Today
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowAllFollowups(true)}
                                style={{
                                    height: "40px",
                                    padding: "0 14px",
                                    borderRadius: "999px",
                                    border: "1px solid #cbd5e1",
                                    background: showAllFollowups ? "#ff7b1c" : "#ffffff",
                                    color: showAllFollowups ? "#ffffff" : "#0f172a",
                                    fontWeight: 700,
                                    fontSize: "12px",
                                }}
                            >
                                All Follow-ups
                            </button>
                            <input
                                type="date"
                                value={showAllFollowups ? "" : followupDateFilter}
                                onChange={(e) => {
                                    setShowAllFollowups(false);
                                    setFollowupDateFilter(e.target.value || todayStr);
                                }}
                                title="Filter by Follow-up Date"
                                style={{
                                    height: "40px",
                                    padding: "0 12px",
                                    borderRadius: "999px",
                                    border: "1px solid #cbd5e1",
                                    background: "#ffffff",
                                    fontWeight: 600,
                                    fontSize: "12px",
                                }}
                            />
                        </>
                    )}
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        style={{ height: "40px", padding: "0 14px", borderRadius: "999px", border: 0, background: "#ffffff", fontWeight: 600, fontSize: "13px" }}
                    >
                        <option value="all">All Statuses ({totalCount})</option>
                        {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "14px" }}>
                <div className="stat-card featured-lime">
                    <div className="stat-card-top"><div className="stat-icon"><Users size={18} /></div><span className="stat-card-label">Total Assigned</span></div>
                    <strong>{totalCount}</strong>
                </div>
                <div className="stat-card">
                    <div className="stat-card-top"><div className="stat-icon"><Sparkles size={18} /></div><span className="stat-card-label">New Leads</span></div>
                    <strong>{newCount}</strong>
                </div>
                <div className="stat-card">
                    <div className="stat-card-top"><div className="stat-icon"><Clock3 size={18} /></div><span className="stat-card-label">In Progress</span></div>
                    <strong>{activeCount}</strong>
                </div>
                <div className="stat-card">
                    <div className="stat-card-top"><div className="stat-icon"><BadgeCheck size={18} /></div><span className="stat-card-label">Converted</span></div>
                    <strong>{convertedCount}</strong>
                </div>
            </div>

            {filteredLeads.length === 0 ? (
                <div className="panel" style={{ padding: "40px", textAlign: "center" }}>
                    <h3>No leads found</h3>
                    <p style={{ color: "#64748b" }}>Admin will assign leads to your account or try changing the status filter.</p>
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "18px" }}>
                    {filteredLeads.map((lead) => {
                        const initials = (lead.institute_name || "IN")
                            .split(" ")
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((w) => w[0].toUpperCase())
                            .join("");
                        return (
                        <div
                            key={lead.id}
                            className="panel"
                            style={{
                                position: "relative",
                                overflow: "hidden",
                                padding: "20px",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                gap: "14px",
                                height: "100%",
                                border: "1px solid #BED0CE",
                                background: "#FDFCFA",
                            }}
                        >
                            {/* Top-left corner star ribbon */}
                            <div
                                style={{
                                    position: "absolute",
                                    top: 0,
                                    left: 0,
                                    width: 0,
                                    height: 0,
                                    borderTop: "36px solid #CFA12C",
                                    borderRight: "36px solid transparent",
                                }}
                            />
                            <span
                                style={{
                                    position: "absolute",
                                    top: "4px",
                                    left: "5px",
                                    color: "#FDFCFA",
                                    fontSize: "10px",
                                    lineHeight: 1,
                                    pointerEvents: "none",
                                }}
                            >
                                ★
                            </span>

                            <div style={{ display: "grid", gap: "12px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                                    <div
                                        style={{
                                            width: "44px",
                                            height: "44px",
                                            flex: "0 0 44px",
                                            borderRadius: "50%",
                                            background: "#465C59",
                                            color: "#FDFCFA",
                                            display: "grid",
                                            placeItems: "center",
                                            fontWeight: 800,
                                            fontSize: "14px",
                                        }}
                                    >
                                        {initials}
                                    </div>
                                    <strong style={{ fontSize: "15px", color: "#2b3b38", lineHeight: 1.35 }}>
                                        {lead.institute_name}
                                    </strong>
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                                    <span
                                        className="badge"
                                        style={{
                                            textTransform: "capitalize",
                                            background: "#edf4f4",
                                            color: "#465C59",
                                            border: "1px solid #BED0CE",
                                            fontWeight: 700,
                                        }}
                                    >
                                        {lead.institute_type}
                                    </span>
                                    {lead.lead_priority && (
                                        <span
                                            className={`badge priority-${lead.lead_priority.toLowerCase()}`}
                                            style={{ textTransform: "capitalize", fontSize: "11px", fontWeight: 700 }}
                                        >
                                            {lead.lead_priority} Priority
                                        </span>
                                    )}
                                </div>

                                <div style={{ display: "grid", gap: "7px", fontSize: "13px", color: "#4f6461" }}>
                                    <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                        <MapPin size={15} color="#CFA12C" /> {lead.state || "-"}
                                    </span>
                                    <a
                                        href={lead.phone ? `tel:${lead.phone}` : undefined}
                                        style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, color: "#2b3b38", textDecoration: "none" }}
                                    >
                                        <Phone size={15} color="#465C59" /> {lead.phone || "-"}
                                    </a>
                                    {lead.latest_followup && (
                                        <div style={{ marginTop: "4px", padding: "8px 10px", borderRadius: "10px", background: "rgba(207, 161, 44, 0.14)", border: "1px solid rgba(207, 161, 44, 0.35)", color: "#7a5b0c", fontSize: "12px", fontWeight: 600 }}>
                                            {lead.latest_followup}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div style={{ paddingTop: "12px", borderTop: "1px solid #f1f5f3", display: "grid", gap: "8px" }}>
                                <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                                    Update Status
                                </label>
                                <select
                                    value={lead.lead_status}
                                    onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                                    style={{ width: "100%", height: "38px", padding: "0 12px", borderRadius: "10px", border: "1px solid #d5e0da", background: "#f8faf9", fontWeight: 600 }}
                                >
                                    {STATUS_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                                <div style={{ display: "flex", gap: "8px" }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFollowupLead(lead);
                                            setFollowupForm({ followup_type: "Call", followup_at: "", note: "" });
                                        }}
                                        style={{
                                            flex: 1,
                                            height: "38px",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            borderRadius: "10px",
                                            border: 0,
                                            background: "#465C59",
                                            color: "#FDFCFA",
                                            fontWeight: 700,
                                            fontSize: "13px",
                                        }}
                                    >
                                        <Calendar size={15} color="#CFA12C" /> Follow-up
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewLead(lead)}
                                        title="View Full Details"
                                        style={{
                                            width: "38px",
                                            height: "38px",
                                            display: "grid",
                                            placeItems: "center",
                                            borderRadius: "10px",
                                            border: "1px solid #d5e0da",
                                            background: "#f8faf9",
                                            color: "#0f172a",
                                        }}
                                    >
                                        <Eye size={16} />
                                    </button>
                                    {lead.website && (
                                        <a
                                            href={lead.website.startsWith("http") ? lead.website : `https://${lead.website}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="Open Website"
                                            style={{
                                                width: "38px",
                                                height: "38px",
                                                display: "grid",
                                                placeItems: "center",
                                                borderRadius: "10px",
                                                border: "1px solid #86efac",
                                                background: "#ecfdf5",
                                                color: "#15803d",
                                            }}
                                        >
                                            <Globe size={16} />
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>
                        );
                    })}
                </div>
            )}

            {followupLead && (
                <div
                    onClick={() => setFollowupLead(null)}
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
                        style={{ padding: "26px", width: "min(480px, 100%)" }}
                    >
                        <div className="panel-heading" style={{ marginBottom: "18px" }}>
                            <div>
                                <p>Schedule Reminder</p>
                                <h3>Follow-up for <span style={{ color: "#16a34a" }}>{followupLead.institute_name}</span></h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setFollowupLead(null)}
                                style={{ border: 0, background: "#f1f5f9", borderRadius: "10px", padding: "8px", display: "grid", placeItems: "center" }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleScheduleFollowup} style={{ display: "grid", gap: "14px" }}>
                            <div>
                                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#1e293b", marginBottom: "6px" }}>
                                    Type
                                </label>
                                <select
                                    value={followupForm.followup_type}
                                    onChange={(e) => setFollowupForm({ ...followupForm, followup_type: e.target.value })}
                                    style={{ width: "100%", height: "42px", padding: "0 12px", borderRadius: "10px", border: "1px solid #d5e0da", background: "#fff" }}
                                >
                                    <option value="Call">Call</option>
                                    <option value="WhatsApp">WhatsApp</option>
                                    <option value="Email">Email</option>
                                    <option value="Meeting">Meeting</option>
                                    <option value="Demo">Demo</option>
                                </select>
                            </div>

                            <div>
                                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#1e293b", marginBottom: "6px" }}>
                                    Follow-up Date & Time
                                </label>
                                <input
                                    type="datetime-local"
                                    required
                                    value={followupForm.followup_at}
                                    onChange={(e) => setFollowupForm({ ...followupForm, followup_at: e.target.value })}
                                    style={{ width: "100%", height: "42px", padding: "0 12px", borderRadius: "10px", border: "1px solid #d5e0da", background: "#fff" }}
                                />
                            </div>

                            <div>
                                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#1e293b", marginBottom: "6px" }}>
                                    Notes
                                </label>
                                <textarea
                                    rows={3}
                                    placeholder="Add context or next steps..."
                                    value={followupForm.note}
                                    onChange={(e) => setFollowupForm({ ...followupForm, note: e.target.value })}
                                    style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid #d5e0da", background: "#fff", resize: "vertical" }}
                                />
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
                                <button
                                    type="button"
                                    onClick={() => setFollowupLead(null)}
                                    style={{ height: "42px", padding: "0 18px", borderRadius: "10px", border: 0, background: "#f1f5f9", color: "#475569", fontWeight: 700, fontSize: "12px" }}
                                >
                                    CANCEL
                                </button>
                                <button
                                    type="submit"
                                    className="primary-button"
                                    disabled={savingFollowup}
                                    style={{ borderRadius: "10px", height: "42px", fontSize: "12px" }}
                                >
                                    <Calendar size={15} /> {savingFollowup ? "SAVING..." : "SCHEDULE FOLLOW-UP"}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
            {viewLead && (
                <div
                    onClick={() => setViewLead(null)}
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
                        style={{ padding: "26px", width: "min(500px, 100%)", maxHeight: "85vh", overflowY: "auto" }}
                    >
                        <div className="panel-heading" style={{ marginBottom: "16px" }}>
                            <div>
                                <p>Lead Details</p>
                                <h3>{viewLead.institute_name}</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewLead(null)}
                                style={{ border: 0, background: "#f1f5f9", borderRadius: "10px", padding: "8px", display: "grid", placeItems: "center" }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div style={{ display: "grid", gap: "10px", fontSize: "14px", color: "#334155" }}>
                            <div><strong>Type:</strong> <span style={{ textTransform: "capitalize" }}>{viewLead.institute_type}</span></div>
                            <div><strong>State:</strong> {viewLead.state || "-"}</div>
                            <div><strong>City:</strong> {viewLead.city || "-"}</div>
                            <div><strong>Phone:</strong> {viewLead.phone || "-"}</div>
                            {viewLead.website && (
                                <div>
                                    <strong>Website:</strong>{" "}
                                    <a
                                        href={viewLead.website.startsWith("http") ? viewLead.website : `https://${viewLead.website}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ color: "#15803d", fontWeight: 600 }}
                                    >
                                        {viewLead.website}
                                    </a>
                                </div>
                            )}
                            <div><strong>Status:</strong> <span className={`badge status-${viewLead.lead_status}`}>{viewLead.lead_status?.replaceAll("_", " ")}</span></div>
                            {viewLead.latest_followup && (
                                <div style={{ marginTop: "6px", padding: "12px", borderRadius: "12px", background: "#fef3c7", color: "#92400e", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                    <strong>Follow-up / Notes:</strong>
                                    <div style={{ marginTop: "4px" }}>{viewLead.latest_followup}</div>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}

export default UserLeads;
