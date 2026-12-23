import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    createInstitute,
    getInstitute,
    updateInstitute,
} from "../services/institutes";
import Toast from "../components/Toast";

const emptyForm = {
    institute_name: "",
    institute_type: "school",
    category: "",
    board_or_affiliation: "",
    state: "",
    district: "",
    city: "",
    address: "",
    pincode: "",
    phone: "",
    email: "",
    website: "",
    contact_person: "",
    designation: "",
    lead_score: 0,
    lead_priority: "medium",
    lead_status: "new",
    source_name: "",
    source_record_id: "",
    source_url: "",
    is_verified: false,
};

function InstituteForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEdit = Boolean(id);

    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [toast, setToast] = useState({ message: "", type: "success" });
    const [fieldErrors, setFieldErrors] = useState({});

    useEffect(() => {
        if (!isEdit) return;

        let active = true;

        const loadInstitute = async () => {
            try {
                const institute = await getInstitute(id);
                if (active) {
                    setForm({
                        ...emptyForm,
                        ...Object.fromEntries(
                            Object.keys(emptyForm).map((key) => [
                                key,
                                institute[key] ?? (typeof emptyForm[key] === "boolean" ? false : ""),
                            ])
                        ),
                    });
                }
            } catch (err) {
                if (active) {
                    setError(
                        err.response?.data?.detail ||
                        "Unable to load institute details."
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        loadInstitute();
        return () => {
            active = false;
        };
    }, [id, isEdit]);

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;
        setFieldErrors((current) => ({ ...current, [name]: "" }));
        setForm((current) => ({
            ...current,
            [name]: type === "checkbox"
                ? checked
                : type === "number"
                    ? Number(value)
                    : value,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        const errors = {};
        if (form.institute_name.trim().length < 2) {
            errors.institute_name = "Institute name must be at least 2 characters.";
        }
        if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
            errors.email = "Enter a valid email address.";
        }
        if (form.phone) {
            const digits = form.phone.replace(/\D/g, "");
            if (digits.length < 7 || digits.length > 15) {
                errors.phone = "Enter a valid phone number.";
            }
        }
        if (form.lead_score < 0 || form.lead_score > 100) {
            errors.lead_score = "Lead score must be between 0 and 100.";
        }

        if (Object.keys(errors).length) {
            setFieldErrors(errors);
            setError("Please correct the highlighted fields.");
            return;
        }

        setSaving(true);

        const payload = Object.fromEntries(
            Object.entries(form).map(([key, value]) => [
                key,
                typeof value === "string" && value.trim() === "" ? null : value,
            ])
        );
        payload.institute_name = form.institute_name.trim();

        try {
            if (isEdit) {
                await updateInstitute(id, payload);
            } else {
                await createInstitute(payload);
            }
            setToast({
                message: isEdit ? "Lead updated successfully." : "Lead created successfully.",
                type: "success",
            });
            window.setTimeout(() => navigate("/leads", { replace: true }), 300);
        } catch (err) {
            const detail = err.response?.data?.detail;
            setError(
                Array.isArray(detail)
                    ? detail.map((item) => item.msg).join(", ")
                    : detail || "Unable to save institute. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div style={styles.center}>Loading institute...</div>;
    }

    return (
        <div style={styles.page}>
            <Toast
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ message: "", type: "success" })}
            />
            <form onSubmit={handleSubmit} style={styles.card}>
                <div style={styles.header}>
                    <div>
                        <h1 style={styles.heading}>
                            {isEdit ? "Edit Lead" : "Add New Lead"}
                        </h1>
                        <p style={styles.subtitle}>
                            Institute and lead information
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate("/leads")}
                        style={styles.secondaryButton}
                    >
                        Back
                    </button>
                </div>

                {error && <div style={styles.error}>{error}</div>}

                <div style={styles.grid}>
                    <label style={styles.field}>
                        <span>Institute Name *</span>
                        <input
                            name="institute_name"
                            value={form.institute_name}
                            onChange={handleChange}
                            required
                            minLength={2}
                            style={styles.input}
                        />
                        {fieldErrors.institute_name && <span style={styles.fieldError}>{fieldErrors.institute_name}</span>}
                    </label>

                    <label style={styles.field}>
                        <span>Institute Type *</span>
                        <select
                            name="institute_type"
                            value={form.institute_type}
                            onChange={handleChange}
                            required
                            style={styles.input}
                        >
                            <option value="school">School</option>
                            <option value="college">College</option>
                            <option value="coaching">Coaching</option>
                        </select>
                    </label>

                    <label style={styles.field}>
                        <span>Category</span>
                        <input name="category" value={form.category ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>Board / Affiliation</span>
                        <input name="board_or_affiliation" value={form.board_or_affiliation ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>State</span>
                        <input name="state" value={form.state ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>District</span>
                        <input name="district" value={form.district ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>City</span>
                        <input name="city" value={form.city ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>Pincode</span>
                        <input name="pincode" value={form.pincode ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>Phone</span>
                        <input name="phone" value={form.phone ?? ""} onChange={handleChange} style={styles.input} />
                        {fieldErrors.phone && <span style={styles.fieldError}>{fieldErrors.phone}</span>}
                    </label>

                    <label style={styles.field}>
                        <span>Email</span>
                        <input type="email" name="email" value={form.email ?? ""} onChange={handleChange} style={styles.input} />
                        {fieldErrors.email && <span style={styles.fieldError}>{fieldErrors.email}</span>}
                    </label>

                    <label style={styles.field}>
                        <span>Website</span>
                        <input type="url" name="website" value={form.website ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>Contact Person</span>
                        <input name="contact_person" value={form.contact_person ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>Designation</span>
                        <input name="designation" value={form.designation ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>Lead Score (0-100)</span>
                        <input
                            type="number"
                            name="lead_score"
                            value={form.lead_score}
                            onChange={handleChange}
                            min={0}
                            max={100}
                            style={styles.input}
                        />
                        {fieldErrors.lead_score && <span style={styles.fieldError}>{fieldErrors.lead_score}</span>}
                    </label>

                    <label style={styles.field}>
                        <span>Lead Priority</span>
                        <select name="lead_priority" value={form.lead_priority} onChange={handleChange} style={styles.input}>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                        </select>
                    </label>

                    <label style={styles.field}>
                        <span>Lead Status</span>
                        <select name="lead_status" value={form.lead_status} onChange={handleChange} style={styles.input}>
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="interested">Interested</option>
                            <option value="follow_up">Follow Up</option>
                            <option value="converted">Converted</option>
                            <option value="not_interested">Not Interested</option>
                        </select>
                    </label>

                    <label style={styles.field}>
                        <span>Source Name</span>
                        <input name="source_name" value={form.source_name ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>Source Record ID</span>
                        <input name="source_record_id" value={form.source_record_id ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.field}>
                        <span>Source URL</span>
                        <input type="url" name="source_url" value={form.source_url ?? ""} onChange={handleChange} style={styles.input} />
                    </label>

                    <label style={styles.fieldWide}>
                        <span>Address</span>
                        <textarea name="address" value={form.address ?? ""} onChange={handleChange} style={styles.textarea} />
                    </label>

                    <label style={{ ...styles.field, flexDirection: "row", alignItems: "center", gap: "10px" }}>
                        <input
                            type="checkbox"
                            name="is_verified"
                            checked={Boolean(form.is_verified)}
                            onChange={handleChange}
                        />
                        <span>Verified Lead</span>
                    </label>
                </div>

                <button type="submit" disabled={saving} style={styles.submitButton}>
                    {saving ? "Saving..." : isEdit ? "Update Lead" : "Create Lead"}
                </button>
            </form>
        </div>
    );
}

const styles = {
    page: {
        padding: "clamp(12px, 3vw, 30px)",
        background: "#f5f7fb",
        fontFamily: "Arial, sans-serif",
    },
    card: {
        width: "100%",
        maxWidth: "900px",
        margin: "0 auto",
        background: "#fff",
        borderRadius: "12px",
        padding: "clamp(16px, 3vw, 28px)",
        boxShadow: "0 4px 18px rgba(15, 23, 42, 0.08)",
    },
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "15px",
        marginBottom: "22px",
    },
    heading: { margin: 0, color: "#1e293b" },
    subtitle: { margin: "7px 0 0", color: "#64748b" },
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "16px",
    },
    field: {
        display: "flex",
        flexDirection: "column",
        gap: "7px",
        color: "#334155",
        fontSize: "14px",
        fontWeight: "600",
    },
    fieldWide: {
        display: "flex",
        flexDirection: "column",
        gap: "7px",
        gridColumn: "1 / -1",
        color: "#334155",
        fontSize: "14px",
        fontWeight: "600",
    },
    input: {
        width: "100%",
        padding: "11px",
        border: "1px solid #cbd5e1",
        borderRadius: "7px",
        background: "#fff",
        fontSize: "14px",
    },
    textarea: {
        width: "100%",
        minHeight: "90px",
        resize: "vertical",
        padding: "11px",
        border: "1px solid #cbd5e1",
        borderRadius: "7px",
        fontFamily: "inherit",
    },
    error: {
        marginBottom: "18px",
        padding: "12px",
        borderRadius: "7px",
        background: "#fee2e2",
        color: "#b91c1c",
    },
    fieldError: {
        color: "#dc2626",
        fontSize: "12px",
        fontWeight: "normal",
    },
    submitButton: {
        width: "100%",
        marginTop: "22px",
        padding: "13px",
        border: "none",
        borderRadius: "7px",
        background: "#2563eb",
        color: "#fff",
        fontWeight: "bold",
        cursor: "pointer",
    },
    secondaryButton: {
        padding: "9px 14px",
        border: "1px solid #cbd5e1",
        borderRadius: "7px",
        background: "#fff",
        color: "#334155",
        cursor: "pointer",
    },
    center: {
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },
};

export default InstituteForm;