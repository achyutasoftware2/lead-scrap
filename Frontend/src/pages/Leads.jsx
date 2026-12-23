
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
    getInstitutesTable,
    deleteInstitute,
} from "../services/institutes";
import { listUsers } from "../services/users";
import { createDataTableButtons, escapeHtml } from "../components/dataTableUtils";
import Toast from "../components/Toast";

const getPriorityStyle = (priority) => {
    const styles = {
        high: { background: "#fee2e2", color: "#b91c1c" },
        medium: { background: "#fef3c7", color: "#92400e" },
        low: { background: "#dcfce7", color: "#166534" },
    };

    return styles[priority?.toLowerCase()] || {
        background: "#f1f5f9",
        color: "#475569",
    };
};

const getStatusStyle = (status) => {
    const styles = {
        new: { background: "#dbeafe", color: "#1d4ed8" },
        contacted: { background: "#e0e7ff", color: "#4338ca" },
        interested: { background: "#dcfce7", color: "#166534" },
        follow_up: { background: "#fef3c7", color: "#92400e" },
        converted: { background: "#d1fae5", color: "#065f46" },
        not_interested: { background: "#fee2e2", color: "#b91c1c" },
    };

    return styles[status?.toLowerCase()] || {
        background: "#f1f5f9",
        color: "#475569",
    };
};

const formatLabel = (value) => {
    if (!value) return "-";

    return value
        .replaceAll("_", " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

function Leads({ instituteType: fixedInstituteType = "", leadStatus: fixedLeadStatus = "", leadPriority: fixedLeadPriority = "", title = "Institute Leads" }) {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const initialSearch = searchParams.get("search") || "";
    const isAllLeadsPage = !fixedInstituteType && !fixedLeadStatus && !fixedLeadPriority;
    const [instituteType, setInstituteType] = useState(fixedInstituteType);
    const [leadStatus, setLeadStatus] = useState(fixedLeadStatus || (isAllLeadsPage ? "new" : ""));
    const [leadPriority, setLeadPriority] = useState(fixedLeadPriority);
    const [assignedToId, setAssignedToId] = useState("");
    const [users, setUsers] = useState([]);
    const [toast, setToast] = useState({ message: "", type: "success" });
    const tableElement = useRef(null);
    const dataTable = useRef(null);
    const filters = useRef({
        institute_type: instituteType,
        lead_status: leadStatus,
        lead_priority: leadPriority,
    });

    useEffect(() => {
        listUsers().then((res) => setUsers(res.users || [])).catch(() => {});
    }, []);

    const handleDelete = useCallback(async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this lead?"
        );

        if (!confirmed) return;

        try {
            await deleteInstitute(id);
            setToast({ message: "Lead deleted successfully.", type: "success" });
            dataTable.current?.ajax.reload();

        } catch (err) {
            console.error("Delete lead error:", err);

            setToast({
                message: err.response?.data?.detail || "Unable to delete lead.",
                type: "error",
            });
        }
    }, []);

    useEffect(() => {
        const element = tableElement.current;
        if (!element || !window.DataTable) {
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
                topStart: { buttons: createDataTableButtons([0, 1, 2, 3, 4, 5, 6], "Excel (Page)") },
                topEnd: "search",
                bottomStart: "info",
                bottomEnd: "paging",
            },
            searchDelay: 350,
            pageLength: 10,
            lengthChange: false,
            order: [[0, "asc"]],
            search: { search: initialSearch },
            ajax: (request, callback) => {
                getInstitutesTable(request, filters.current)
                    .then(callback)
                    .catch((err) => {
                        setToast({
                            message: err.response?.data?.detail || "Unable to load leads.",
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
                    data: "institute_name",
                    render: (value, type, row) => {
                        if (type !== "display") return value;
                        const userBadge = row?.assigned_username
                            ? `<div style="margin-top:4px;font-size:11px;color:#15803d;font-weight:700;">👤 ${escapeHtml(row.assigned_username)}</div>`
                            : "";
                        return `<strong>${escapeHtml(value)}</strong>${userBadge}`;
                    },
                },
                {
                    data: "institute_type",
                    render: (value, type) => type === "display" ? escapeHtml(formatLabel(value)) : value,
                },
                {
                    data: null,
                    render: (_value, type, row) => {
                        const location = [row.city, row.state].filter(Boolean).join(", ") || "-";
                        return type === "display" ? escapeHtml(location) : location;
                    },
                },
                {
                    data: "phone",
                    render: (value, type) => type === "display" ? escapeHtml(value || "-") : value,
                },
                {
                    data: "email",
                    render: (value, type) => type === "display" ? escapeHtml(value || "-") : value,
                },
                {
                    data: "lead_priority",
                    render: (value, type) => {
                        if (type !== "display") return value;
                        const style = getPriorityStyle(value);
                        return `<span class="badge" style="background:${style.background};color:${style.color}">${escapeHtml(formatLabel(value))}</span>`;
                    },
                },
                {
                    data: "lead_status",
                    render: (value, type, row) => {
                        if (type !== "display") return value;
                        const style = getStatusStyle(value);
                        const noteHtml = row?.latest_followup
                            ? `<div style="margin-top:4px;font-size:11px;color:#92400e;background:#fef3c7;padding:3px 7px;border-radius:6px;max-width:220px;white-space:normal;">${escapeHtml(row.latest_followup)}</div>`
                            : "";
                        return `<span class="badge" style="background:${style.background};color:${style.color}">${escapeHtml(formatLabel(value))}</span>${noteHtml}`;
                    },
                },
                {
                    data: null,
                    orderable: false,
                    searchable: false,
                    render: (_value, _type, row) => `
                        <div class="datatable-actions">
                            <button type="button" class="datatable-action-button" data-lead-action="view" data-lead-id="${escapeHtml(row.id)}">View</button>
                            <button type="button" class="datatable-action-button" data-lead-action="edit" data-lead-id="${escapeHtml(row.id)}">Edit</button>
                            <button type="button" class="datatable-action-button danger" data-lead-action="delete" data-lead-id="${escapeHtml(row.id)}">Delete</button>
                        </div>
                    `,
                },
            ],
            language: {
                emptyTable: "No leads found.",
                processing: "Loading leads...",
            },
        });
        dataTable.current = table;

        const handleTableClick = (event) => {
            const button = event.target.closest("[data-lead-action]");
            if (!button || !element.contains(button)) return;
            const id = Number(button.dataset.leadId);
            if (!Number.isSafeInteger(id)) return;

            if (button.dataset.leadAction === "view") navigate(`/leads/${id}`);
            if (button.dataset.leadAction === "edit") navigate(`/leads/${id}/edit`);
            if (button.dataset.leadAction === "delete") handleDelete(id);
        };
        element.addEventListener("click", handleTableClick);

        return () => {
            element.removeEventListener("click", handleTableClick);
            table.destroy();
            dataTable.current = null;
        };
    }, [handleDelete, initialSearch, navigate]);

    return (
        <div style={styles.container}>
            <Toast
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ message: "", type: "success" })}
            />

            {/* Header */}
            <div style={styles.header}>
                <div>
                    <h1 style={styles.heading}>{title}</h1>
                    <p style={styles.subHeading}>
                        Manage all your school, college and coaching leads.
                    </p>
                </div>

                <button
                    style={styles.addButton}
                    onClick={() => navigate("/leads/new")}
                >
                    + Add New Lead
                </button>
            </div>

            {/* Filters */}
            <div style={styles.filterBox}>
                <select
                    value={instituteType}
                    onChange={(e) => {
                        const value = e.target.value;
                        filters.current = { ...filters.current, institute_type: value };
                        setInstituteType(value);
                        dataTable.current?.ajax.reload();
                    }}
                    style={styles.select}
                >
                    <option value="">All Institute Types</option>
                    <option value="school">School</option>
                    <option value="college">College</option>
                    <option value="coaching">Coaching</option>
                </select>

                <select
                    value={leadStatus}
                    onChange={(e) => {
                        const value = e.target.value;
                        filters.current = { ...filters.current, lead_status: value };
                        setLeadStatus(value);
                        dataTable.current?.ajax.reload();
                    }}
                    style={styles.select}
                >
                    <option value="">All Status</option>
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="interested">Interested</option>
                    <option value="follow_up">Follow Up</option>
                    <option value="converted">Converted</option>
                    <option value="not_interested">Not Interested</option>
                </select>

                <select
                    value={leadPriority}
                    onChange={(e) => {
                        const value = e.target.value;
                        filters.current = { ...filters.current, lead_priority: value };
                        setLeadPriority(value);
                        dataTable.current?.ajax.reload();
                    }}
                    style={styles.select}
                >
                    <option value="">All Priorities</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                </select>

                <select
                    value={assignedToId}
                    onChange={(e) => {
                        const value = e.target.value;
                        filters.current = { ...filters.current, assigned_to_id: value };
                        setAssignedToId(value);
                        dataTable.current?.ajax.reload();
                    }}
                    style={styles.select}
                >
                    <option value="">All Users</option>
                    {users.map((u) => (
                        <option key={u.id} value={u.id}>{u.username}</option>
                    ))}
                </select>

                <button
                    type="button"
                    style={styles.clearButton}
                    onClick={() => {
                        filters.current = {
                            institute_type: fixedInstituteType,
                            lead_status: fixedLeadStatus,
                            lead_priority: fixedLeadPriority,
                            assigned_to_id: "",
                        };
                        setInstituteType(fixedInstituteType);
                        setLeadStatus(fixedLeadStatus);
                        setLeadPriority(fixedLeadPriority);
                        setAssignedToId("");
                        dataTable.current?.search("").draw();
                    }}
                >
                    Clear
                </button>

            </div>

            {/* Table */}
            <div className="data-table-wrapper" style={styles.tableContainer}>
                <table ref={tableElement} className="data-table" style={styles.table}>
                    <thead>
                        <tr style={styles.tableHeader}>
                            <th style={styles.th}>Institute Name</th>
                            <th style={styles.th}>Type</th>
                            <th style={styles.th}>Location</th>
                            <th style={styles.th}>Phone</th>
                            <th style={styles.th}>Email</th>
                            <th style={styles.th}>Priority</th>
                            <th style={styles.th}>Status</th>
                            <th style={styles.th}>Actions</th>
                        </tr>
                    </thead>
                </table>
            </div>

        </div>
    );
}

const styles = {
    container: {
        padding: "clamp(12px, 3vw, 30px)",
        background: "#f5f7fb",
        minHeight: "100vh",
        fontFamily: "Arial, sans-serif",
    },

    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "15px",
        flexWrap: "wrap",
        marginBottom: "25px",
    },

    heading: {
        fontSize: "28px",
        color: "#1e293b",
        margin: 0,
    },

    subHeading: {
        color: "#64748b",
        marginTop: "8px",
    },

    addButton: {
        background: "#2563eb",
        color: "#fff",
        border: "none",
        padding: "12px 18px",
        borderRadius: "7px",
        cursor: "pointer",
        fontWeight: "bold",
    },

    filterBox: {
        display: "flex",
        gap: "12px",
        flexWrap: "wrap",
        background: "#fff",
        padding: "18px",
        borderRadius: "10px",
        marginBottom: "20px",
        boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
    },

    select: {
        minWidth: "170px",
        padding: "11px",
        border: "1px solid #cbd5e1",
        borderRadius: "6px",
        background: "#fff",
    },

    clearButton: {
        padding: "11px 14px",
        border: "1px solid #cbd5e1",
        borderRadius: "6px",
        background: "#fff",
        color: "#475569",
        cursor: "pointer",
    },

    tableContainer: {
        background: "#fff",
        borderRadius: "10px",
        overflowX: "auto",
        boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
    },

    table: {
        width: "100%",
        borderCollapse: "collapse",
        minWidth: "1100px",
    },

    tableHeader: {
        background: "#f8fafc",
    },

    th: {
        textAlign: "left",
        padding: "15px 12px",
        color: "#475569",
        fontSize: "13px",
        borderBottom: "1px solid #e2e8f0",
        whiteSpace: "nowrap",
    },

};

export default Leads;
