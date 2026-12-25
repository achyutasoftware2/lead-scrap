import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, Search, Bell, ChevronDown, LogOut, LayoutGrid, Sun, Moon } from "lucide-react";
import { getLoggedInAdmin } from "../services/auth";
import { getUserActivities, getMyLeads } from "../services/users";

function Header({ onMenu, onLogout, onProfile }) {
    const navigate = useNavigate();
    const [admin] = useState(() => getLoggedInAdmin());
    const [search, setSearch] = useState("");
    const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
    const [notifOpen, setNotifOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);

    const isAdmin = (admin?.role || "admin").toLowerCase() !== "user";

    const loadNotifications = () => {
        if (isAdmin) {
            getUserActivities()
                .then((res) => setNotifications(res.activities || []))
                .catch(() => {});
        } else {
            const todayStr = new Date().toISOString().slice(0, 10);
            getMyLeads()
                .then((res) => {
                    const leads = res.data || [];
                    const dueToday = leads
                        .filter((l) => l.lead_status === "follow_up" && l.latest_followup && l.latest_followup.includes(`At: ${todayStr}`))
                        .map((l) => ({
                            id: `fu-${l.id}`,
                            institute_id: l.id,
                            institute_name: l.institute_name,
                            username: "Follow-up Today",
                            old_status: "follow_up",
                            new_status: "due today",
                            note: l.latest_followup,
                            isUserFollowup: true,
                        }));
                    setNotifications(dueToday);
                })
                .catch(() => {});
        }
    };

    useEffect(() => {
        loadNotifications();
    }, [isAdmin]);

    const toggleNotif = () => {
        const next = !notifOpen;
        setNotifOpen(next);
        if (next) loadNotifications();
    };

    const toggleTheme = () => {
        const next = theme === "teal" ? "navy" : "teal";
        setTheme(next);
        localStorage.setItem("theme", next);
        document.documentElement.setAttribute("data-theme", next);
    };

    const submitSearch = (event) => {
        event.preventDefault();
        const query = search.trim();
        navigate(query ? `/leads?search=${encodeURIComponent(query)}` : "/leads");
    };

    return (
        <header className="top-header">
            <div className="header-title-wrap">
                <button type="button" className="mobile-menu" onClick={onMenu} aria-label="Open menu">
                    <Menu size={20} />
                </button>
                <div className="header-title-icon">
                    <LayoutGrid size={17} />
                </div>
                <span className="header-title-text">Overview</span>
            </div>

            <form className="global-search" onSubmit={submitSearch}>
                <Search size={17} />
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search here..."
                />
            </form>

            <div className="header-actions">
                <button
                    type="button"
                    className="icon-button"
                    onClick={toggleTheme}
                    aria-label="Toggle theme"
                    title={`Theme: ${theme.toUpperCase()} (Click to switch)`}
                >
                    {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <div style={{ position: "relative" }}>
                    <button
                        type="button"
                        className="icon-button"
                        aria-label="Notifications"
                        onClick={toggleNotif}
                        style={{ position: "relative" }}
                    >
                        <Bell size={19} />
                        {notifications.length > 0 && (
                            <span
                                style={{
                                    position: "absolute",
                                    top: "-2px",
                                    right: "-2px",
                                    minWidth: "17px",
                                    height: "17px",
                                    padding: "0 4px",
                                    borderRadius: "999px",
                                    background: "#ff7b1c",
                                    color: "#ffffff",
                                    fontSize: "10px",
                                    fontWeight: 800,
                                    display: "grid",
                                    placeItems: "center",
                                }}
                            >
                                {notifications.length > 9 ? "9+" : notifications.length}
                            </span>
                        )}
                    </button>

                    {notifOpen && (
                        <div
                            className="panel"
                            style={{
                                position: "absolute",
                                right: 0,
                                top: "50px",
                                width: "min(340px, 86vw)",
                                maxHeight: "360px",
                                overflowY: "auto",
                                padding: "14px",
                                zIndex: 80,
                                display: "grid",
                                gap: "8px",
                            }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "8px", borderBottom: "1px solid var(--border-soft)" }}>
                                <strong style={{ fontSize: "13px" }}>
                                    {isAdmin ? "User Activity Notifications" : "Today's Follow-up Reminders"}
                                </strong>
                                <button
                                    type="button"
                                    onClick={() => setNotifOpen(false)}
                                    style={{ border: 0, background: "transparent", color: "#ff7b1c", fontSize: "12px", fontWeight: 700 }}
                                >
                                    Close
                                </button>
                            </div>

                            {notifications.length === 0 ? (
                                <p style={{ margin: "12px 0", textAlign: "center", fontSize: "12px", color: "var(--ink-500)" }}>
                                    No recent activity yet.
                                </p>
                            ) : (
                                notifications.slice(0, 10).map((act) => (
                                    <div
                                        key={act.id}
                                        onClick={() => {
                                            setNotifOpen(false);
                                            navigate(act.isUserFollowup ? "/user/leads?status=follow_up" : `/leads/${act.institute_id}`);
                                        }}
                                        style={{
                                            padding: "10px",
                                            borderRadius: "10px",
                                            background: "var(--surface-soft)",
                                            border: "1px solid var(--border-soft)",
                                            cursor: "pointer",
                                            fontSize: "12px",
                                        }}
                                    >
                                        <div>
                                            <strong>{act.username}</strong> updated <strong>{act.institute_name}</strong>
                                        </div>
                                        <div style={{ marginTop: "3px", color: "#ff7b1c", fontWeight: 700 }}>
                                            {act.old_status || "new"} → {act.new_status?.replaceAll("_", " ")}
                                        </div>
                                        {act.note && (
                                            <div style={{ marginTop: "3px", color: "var(--ink-500)", fontSize: "11px" }}>
                                                {act.note}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
                <button type="button" className="profile-button" onClick={onProfile}>
                    <div className="avatar">{admin?.username?.charAt(0)?.toUpperCase() || "A"}</div>
                    <div className="profile-copy">
                        <strong>{admin?.username || "Admin"}</strong>
                        <span>Administrator</span>
                    </div>
                    <ChevronDown size={15} />
                </button>
                <button type="button" className="header-logout" onClick={onLogout} title="Logout">
                    <LogOut size={18} />
                </button>
            </div>
        </header>
    );
}

export default Header;
