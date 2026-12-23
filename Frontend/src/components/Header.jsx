import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, Search, Bell, ChevronDown, LogOut, LayoutGrid } from "lucide-react";
import { getLoggedInAdmin } from "../services/auth";

function Header({ onMenu, onLogout, onProfile }) {
    const navigate = useNavigate();
    const [admin] = useState(() => getLoggedInAdmin());
    const [search, setSearch] = useState("");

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
                <button type="button" className="icon-button" aria-label="Notifications">
                    <Bell size={19} />
                </button>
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
