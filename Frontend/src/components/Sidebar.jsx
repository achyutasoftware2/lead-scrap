import { NavLink, useLocation } from "react-router-dom";
import { BarChart3, LogOut, Settings, X } from "lucide-react";
import { getLoggedInAdmin } from "../services/auth";

function Sidebar({ menuGroups, collapsed, mobileOpen, onClose, onLogout }) {
    const location = useLocation();
    const isUser = getLoggedInAdmin()?.role === "user";
    return (
        <>
            {mobileOpen && (
                <button
                    className="sidebar-backdrop"
                    type="button"
                    aria-label="Close sidebar"
                    onClick={onClose}
                />
            )}
            <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
                <div className="sidebar-brand">
                    <div className="brand-mark">ERP</div>
                    {!collapsed && (
                        <div>
                            <strong>Lead Generator</strong>
                            <span>{isUser ? "Sales CRM" : "Admin CRM"}</span>
                        </div>
                    )}
                    <button type="button" className="sidebar-close" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {menuGroups.map((group) => (
                        <div className="nav-group" key={group.label}>
                            {!collapsed && <p className="nav-label">{group.label}</p>}
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <NavLink
                                        key={item.to}
                                        to={item.to}
                                        onClick={onClose}
                                        className={() => {
                                            const currentFull = location.pathname + location.search;
                                            const active = item.to.includes("?")
                                                ? currentFull === item.to
                                                : location.pathname === item.to && !location.search;
                                            return `nav-item ${active ? "active" : ""}`;
                                        }}
                                        title={collapsed ? item.label : undefined}
                                    >
                                        <Icon size={18} />
                                        {!collapsed && <span>{item.label}</span>}
                                    </NavLink>
                                );
                            })}
                        </div>
                    ))}

                    <div className="nav-group nav-bottom">
                        {!isUser && (
                            <>
                                <p className="nav-label">{collapsed ? "" : "Analytics"}</p>
                                <NavLink to="/reports" onClick={onClose} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
                                    <BarChart3 size={18} />
                                    {!collapsed && <span>Reports & Analytics</span>}
                                </NavLink>
                            </>
                        )}
                        <p className="nav-label">{collapsed ? "" : "System"}</p>
                        <NavLink to="/settings" onClick={onClose} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
                            <Settings size={18} />
                            {!collapsed && <span>Settings</span>}
                        </NavLink>
                        <button type="button" className="nav-item" onClick={onLogout}>
                            <LogOut size={18} />
                            {!collapsed && <span>Logout</span>}
                        </button>
                    </div>
                </nav>
            </aside>
        </>
    );
}

export default Sidebar;
