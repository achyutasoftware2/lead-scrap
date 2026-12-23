import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Edit3, Mail, MapPin, Phone, Globe, BadgeCheck } from "lucide-react";
import { getInstitute } from "../services/institutes";

function Detail({ label, value }) {
    return (
        <div className="detail-item">
            <span>{label}</span>
            <strong>{value || "-"}</strong>
        </div>
    );
}

function InstituteDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [lead, setLead] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        getInstitute(id)
            .then((data) => active && setLead(data))
            .catch((err) => active && setError(err.response?.data?.detail || "Unable to load lead details"))
            .finally(() => active && setLoading(false));
        return () => { active = false; };
    }, [id]);

    if (loading) return <div className="loading-state">Loading institute details...</div>;
    if (error) return <div className="error-state">{error}</div>;
    if (!lead) return null;

    return (
        <div>
            <div className="page-heading">
                <div>
                    <button type="button" className="back-button" onClick={() => navigate("/leads")}>
                        <ArrowLeft size={17} /> Back to Leads
                    </button>
                    <h1>{lead.institute_name}</h1>
                </div>
                <button type="button" className="primary-button" onClick={() => navigate(`/leads/${id}/edit`)}>
                    <Edit3 size={17} /> Edit Lead
                </button>
            </div>

            <div className="profile-grid">
                <section className="panel profile-summary">
                    <div className="profile-avatar">{lead.institute_name.charAt(0).toUpperCase()}</div>
                    <h2>{lead.institute_name}</h2>
                    <p>{lead.category || lead.institute_type}</p>
                    {lead.is_verified && <span className="verified-badge"><BadgeCheck size={15} /> Verified</span>}
                    <div className="profile-meta">
                        {lead.phone && <span><Phone size={15} /> {lead.phone}</span>}
                        {lead.email && <span><Mail size={15} /> {lead.email}</span>}
                        {lead.website && <span><Globe size={15} /> {lead.website}</span>}
                        <span><MapPin size={15} /> {[lead.city, lead.district, lead.state].filter(Boolean).join(", ") || "-"}</span>
                    </div>
                </section>

                <section className="panel">
                    <h3>Institute Information</h3>
                    <div className="detail-grid">
                        <Detail label="Institute Type" value={lead.institute_type} />
                        <Detail label="Category" value={lead.category} />
                        <Detail label="Board / Affiliation" value={lead.board_or_affiliation} />
                        <Detail label="Lead Score" value={`${lead.lead_score}/100`} />
                        <Detail label="Priority" value={lead.lead_priority} />
                        <Detail label="Status" value={lead.lead_status} />
                    </div>
                </section>

                <section className="panel">
                    <h3>Address</h3>
                    <div className="detail-grid">
                        <Detail label="State" value={lead.state} />
                        <Detail label="District" value={lead.district} />
                        <Detail label="City" value={lead.city} />
                        <Detail label="Pincode" value={lead.pincode} />
                        <Detail label="Full Address" value={lead.address} />
                    </div>
                </section>

                <section className="panel">
                    <h3>Source & Dates</h3>
                    <div className="detail-grid">
                        <Detail label="Source Name" value={lead.source_name} />
                        <Detail label="Source Record ID" value={lead.source_record_id} />
                        <Detail
                            label="Website"
                            value={
                                lead.website ? (
                                    <a
                                        href={lead.website.startsWith("http") ? lead.website : `https://${lead.website}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ color: "#15803d", fontWeight: 700 }}
                                    >
                                        {lead.website}
                                    </a>
                                ) : "-"
                            }
                        />
                        <Detail label="Source URL" value={lead.source_url} />
                        <Detail label="Created" value={lead.created_at ? new Date(lead.created_at).toLocaleString() : "-"} />
                        <Detail label="Updated" value={lead.updated_at ? new Date(lead.updated_at).toLocaleString() : "-"} />
                    </div>
                </section>

                {lead.latest_followup && (
                    <section className="panel" style={{ gridColumn: "1 / -1" }}>
                        <h3>Follow-up & User Activity</h3>
                        <div style={{ padding: "12px 14px", borderRadius: "12px", background: "#fef3c7", color: "#92400e", fontSize: "14px", fontWeight: 600 }}>
                            {lead.latest_followup}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}

export default InstituteDetails;
