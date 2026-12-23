import { useEffect, useState } from "react";
import { UserPlus, RefreshCw, Activity, Users, Trash2, Power, Eye, X, Pencil } from "lucide-react";
import { createUser, deleteUser, distributeLeads, getUserActivities, getUserDetails, listUsers, toggleUserActive, updateUser } from "../services/users";
import Toast from "../components/Toast";

function AdminUsers() {
    const [users, setUsers] = useState([]);
    const [activities, setActivities] = useState([]);
    const [form, setForm] = useState({ username: "", email: "", password: "" });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [selectedActivity, setSelectedActivity] = useState(null);
    const [selectedUserDetails, setSelectedUserDetails] = useState(null);
    const [editingUser, setEditingUser] = useState(null);
    const [editForm, setEditForm] = useState({ username: "", email: "" });
    const [toast, setToast] = useState({ message: "", type: "success" });

    const loadAll = async () => {
        try {
            const [uRes, aRes] = await Promise.all([listUsers(), getUserActivities()]);
            setUsers(uRes.users || []);
            setActivities(aRes.activities || []);
        } catch (err) {
            setToast({ message: err.response?.data?.detail || "Failed to load users.", type: "error" });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await createUser(form);
            setToast({ message: res.message || "User created!", type: "success" });
            setForm({ username: "", email: "", password: "" });
            await loadAll();
        } catch (err) {
            const detail = err.response?.data?.detail;
            const msg = Array.isArray(detail)
                ? detail.map((d) => d.msg).join(", ")
                : detail || "Failed to create user.";
            setToast({ message: msg, type: "error" });
        } finally {
            setSaving(false);
        }
    };

    const handleDistribute = async () => {
        try {
            const res = await distributeLeads();
            setToast({ message: res.message, type: "success" });
            await loadAll();
        } catch (err) {
            setToast({ message: err.response?.data?.detail || "Distribution failed.", type: "error" });
        }
    };

    const handleToggleActive = async (userId) => {
        try {
            const res = await toggleUserActive(userId);
            setToast({ message: res.message, type: "success" });
            await loadAll();
        } catch (err) {
            setToast({ message: err.response?.data?.detail || "Failed to update status.", type: "error" });
        }
    };

    const handleDeleteUser = async (userId, username) => {
        if (!window.confirm(`Are you sure you want to delete user "${username}"?`)) return;
        try {
            const res = await deleteUser(userId);
            setToast({ message: res.message, type: "success" });
            await loadAll();
        } catch (err) {
            setToast({ message: err.response?.data?.detail || "Failed to delete user.", type: "error" });
        }
    };

    const handleViewUser = async (userId) => {
        try {
            const res = await getUserDetails(userId);
            setSelectedUserDetails(res);
        } catch (err) {
            setToast({ message: err.response?.data?.detail || "Failed to load user details.", type: "error" });
        }
    };

    const handleSaveEdit = async (e) => {
        e.preventDefault();
        if (!editingUser) return;
        try {
            const res = await updateUser(editingUser.id, editForm);
            setToast({ message: res.message, type: "success" });
            setEditingUser(null);
            await loadAll();
        } catch (err) {
            setToast({ message: err.response?.data?.detail || "Failed to update user.", type: "error" });
        }
    };

    if (loading) return <div className="loading-state">Loading Users & Activities...</div>;

    return (
        <div style={{ display: "grid", gap: "20px" }}>
            <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: "", type: "success" })} />

            <div className="page-heading" style={{ marginBottom: 0 }}>
                <div>
                    <p className="eyebrow">Team & Distribution</p>
                    <h1>User Management</h1>
                </div>
                <button type="button" className="primary-button" onClick={handleDistribute}>
                    <RefreshCw size={16} /> Distribute Unassigned Leads Equally
                </button>
            </div>

            <section className="panel" style={{ padding: "22px" }}>
                <div className="panel-heading">
                    <div><p>Create Account</p><h3>Add Sales User</h3></div>
                    <UserPlus size={18} />
                </div>
                <form onSubmit={handleCreate} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px", marginTop: "12px" }}>
                    <input
                        type="text"
                        required
                        placeholder="Username"
                        value={form.username}
                        onChange={(e) => setForm({ ...form, username: e.target.value })}
                        style={{ height: "42px", padding: "0 14px", borderRadius: "12px", border: "1px solid #d5e0da" }}
                    />
                    <input
                        type="email"
                        required
                        placeholder="Email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        style={{ height: "42px", padding: "0 14px", borderRadius: "12px", border: "1px solid #d5e0da" }}
                    />
                    <input
                        type="password"
                        required
                        minLength={6}
                        placeholder="Password (min 6 chars)"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        style={{ height: "42px", padding: "0 14px", borderRadius: "12px", border: "1px solid #d5e0da" }}
                    />
                    <button type="submit" className="primary-button" disabled={saving}>
                        {saving ? "Creating..." : "Create User"}
                    </button>
                </form>
            </section>

            <section className="panel table-panel">
                <div className="panel-heading">
                    <div><p>Active Team</p><h3>Sales Users ({users.length})</h3></div>
                    <Users size={18} />
                </div>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr><th>Username</th><th>Email</th><th>Assigned Leads</th><th>Status</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                            {users.map((u) => (
                                <tr key={u.id}>
                                    <td><strong>{u.username}</strong></td>
                                    <td>{u.email || "-"}</td>
                                    <td><span className="badge status-new">{u.assigned_leads} leads</span></td>
                                    <td>
                                        <span className={`badge ${u.is_active ? "status-converted" : "status-not_interested"}`}>
                                            {u.is_active ? "Active" : "Inactive"}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="row-actions">
                                            <button
                                                type="button"
                                                onClick={() => handleViewUser(u.id)}
                                                title="View User Leads & Activity"
                                            >
                                                <Eye size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingUser(u);
                                                    setEditForm({ username: u.username, email: u.email || "" });
                                                }}
                                                title="Edit User"
                                            >
                                                <Pencil size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleToggleActive(u.id)}
                                                title={u.is_active ? "Deactivate User" : "Activate User"}
                                            >
                                                <Power size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                className="danger"
                                                onClick={() => handleDeleteUser(u.id, u.username)}
                                                title="Delete User"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {users.length === 0 && <tr><td colSpan="5" className="empty-cell">No users created yet.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="panel table-panel">
                <div className="panel-heading">
                    <div><p>Live Updates</p><h3>Recent User Activity</h3></div>
                    <Activity size={18} />
                </div>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr><th>User</th><th>Institute</th><th>Old Status</th><th>New Status</th><th>Follow-up / Notes</th><th>View</th></tr>
                        </thead>
                        <tbody>
                            {activities.map((act) => (
                                <tr key={act.id}>
                                    <td><strong>{act.username}</strong></td>
                                    <td>{act.institute_name}</td>
                                    <td><span className="badge">{act.old_status || "-"}</span></td>
                                    <td><span className={`badge status-${act.new_status}`}>{act.new_status?.replaceAll("_", " ")}</span></td>
                                    <td style={{ maxWidth: "240px", fontSize: "12px", color: "#475569", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{act.note || "-"}</td>
                                    <td>
                                        <div className="row-actions">
                                            <button type="button" onClick={() => setSelectedActivity(act)} title="View Activity">
                                                <Eye size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {activities.length === 0 && <tr><td colSpan="6" className="empty-cell">No user activity recorded yet.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>

            {selectedActivity && (
                <div
                    onClick={() => setSelectedActivity(null)}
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
                                <p>User Activity Details</p>
                                <h3>{selectedActivity.institute_name}</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedActivity(null)}
                                style={{ border: 0, background: "#f1f5f9", borderRadius: "10px", padding: "8px", display: "grid", placeItems: "center" }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div style={{ display: "grid", gap: "10px", fontSize: "14px", color: "#334155" }}>
                            <div><strong>User:</strong> {selectedActivity.username}</div>
                            <div><strong>Old Status:</strong> <span className="badge">{selectedActivity.old_status || "-"}</span></div>
                            <div><strong>New Status:</strong> <span className={`badge status-${selectedActivity.new_status}`}>{selectedActivity.new_status?.replaceAll("_", " ")}</span></div>
                            {selectedActivity.note && (
                                <div style={{ marginTop: "6px", padding: "12px", borderRadius: "12px", background: "#fef3c7", color: "#92400e", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                    <strong>Follow-up / Notes:</strong>
                                    <div style={{ marginTop: "4px" }}>{selectedActivity.note}</div>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            )}

            {selectedUserDetails && (
                <div
                    onClick={() => setSelectedUserDetails(null)}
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
                        style={{ padding: "26px", width: "min(760px, 100%)", maxHeight: "88vh", overflowY: "auto" }}
                    >
                        <div className="panel-heading" style={{ marginBottom: "16px" }}>
                            <div>
                                <p>Sales User Overview</p>
                                <h3>{selectedUserDetails.user.username} ({selectedUserDetails.user.email})</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedUserDetails(null)}
                                style={{ border: 0, background: "#f1f5f9", borderRadius: "10px", padding: "8px", display: "grid", placeItems: "center" }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <h4 style={{ margin: "0 0 10px", fontSize: "14px" }}>Assigned Leads ({selectedUserDetails.leads.length})</h4>
                        <div className="table-wrapper" style={{ marginBottom: "20px" }}>
                            <table className="data-table" style={{ minWidth: "500px" }}>
                                <thead>
                                    <tr><th>Institute</th><th>Type</th><th>Phone</th><th>Status</th></tr>
                                </thead>
                                <tbody>
                                    {selectedUserDetails.leads.map((l) => (
                                        <tr key={l.id}>
                                            <td><strong>{l.institute_name}</strong></td>
                                            <td>{l.institute_type}</td>
                                            <td>{l.phone || "-"}</td>
                                            <td><span className={`badge status-${l.lead_status}`}>{l.lead_status?.replaceAll("_", " ")}</span></td>
                                        </tr>
                                    ))}
                                    {selectedUserDetails.leads.length === 0 && <tr><td colSpan="4" className="empty-cell">No leads assigned.</td></tr>}
                                </tbody>
                            </table>
                        </div>

                        <h4 style={{ margin: "0 0 10px", fontSize: "14px" }}>User Activity ({selectedUserDetails.activities.length})</h4>
                        <div className="table-wrapper">
                            <table className="data-table" style={{ minWidth: "500px" }}>
                                <thead>
                                    <tr><th>Institute</th><th>Old → New</th><th>Notes</th></tr>
                                </thead>
                                <tbody>
                                    {selectedUserDetails.activities.map((a) => (
                                        <tr key={a.id}>
                                            <td><strong>{a.institute_name}</strong></td>
                                            <td>{a.old_status} → {a.new_status}</td>
                                            <td style={{ fontSize: "12px", color: "#475569" }}>{a.note || "-"}</td>
                                        </tr>
                                    ))}
                                    {selectedUserDetails.activities.length === 0 && <tr><td colSpan="3" className="empty-cell">No activity yet.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            )}
            {editingUser && (
                <div
                    onClick={() => setEditingUser(null)}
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
                        style={{ padding: "26px", width: "min(440px, 100%)" }}
                    >
                        <div className="panel-heading" style={{ marginBottom: "16px" }}>
                            <div>
                                <p>Update Account</p>
                                <h3>Edit {editingUser.username}</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingUser(null)}
                                style={{ border: 0, background: "#f1f5f9", borderRadius: "10px", padding: "8px", display: "grid", placeItems: "center" }}
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleSaveEdit} style={{ display: "grid", gap: "12px" }}>
                            <input
                                type="text"
                                required
                                placeholder="Username"
                                value={editForm.username}
                                onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                                style={{ height: "42px", padding: "0 14px", borderRadius: "12px", border: "1px solid #d5e0da" }}
                            />
                            <input
                                type="email"
                                required
                                placeholder="Email"
                                value={editForm.email}
                                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                                style={{ height: "42px", padding: "0 14px", borderRadius: "12px", border: "1px solid #d5e0da" }}
                            />
                            <button type="submit" className="primary-button">Save Changes</button>
                        </form>
                    </section>
                </div>
            )}
        </div>
    );
}

export default AdminUsers;
