import { useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
    BarChart3,
    ChevronLeft,
    ChevronRight,
    CircleAlert,
    Clock3,
    GraduationCap,
    LayoutDashboard,
    ListFilter,
    School,
    TrendingUp,
    Users,
    X,
    Search,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import { logoutAdmin, getLoggedInAdmin } from "../services/auth";

const menuGroups = [
    {
        label: "Main Menu",
        items: [
            { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
            { label: "All Leads", to: "/leads", icon: Users },
            { label: "Users & Activity", to: "/users", icon: Users },
            { label: "Schools", to: "/schools", icon: School },
            { label: "Colleges", to: "/colleges", icon: GraduationCap },
            { label: "Coaching Institutes", to: "/coaching", icon: TrendingUp },
            { label: "Scraper Management", to: "/scraper", icon: Search },
        ],
    },
    {
        label: "Lead Management",
        items: [
            { label: "New Leads", to: "/leads/new-status", icon: ListFilter },
            { label: "High Priority", to: "/leads/high-priority", icon: CircleAlert },
            { label: "Contacted", to: "/leads/contacted", icon: Users },
            { label: "Interested", to: "/leads/interested", icon: TrendingUp },
            { label: "Follow-up", to: "/leads/follow-up", icon: Clock3 },
            { label: "Converted", to: "/leads/converted", icon: BarChart3 },
            { label: "Not Interested", to: "/leads/not-interested", icon: X },
        ],
    },
];

const userMenuGroups = [
    {
        label: "Sales Panel",
        items: [
            { label: "All My Leads", to: "/user/leads", icon: Users },
        ],
    },
    {
        label: "Lead Status",
        items: [
            { label: "New", to: "/user/leads?status=new", icon: ListFilter },
            { label: "Contacted", to: "/user/leads?status=contacted", icon: Users },
            { label: "Interested", to: "/user/leads?status=interested", icon: TrendingUp },
            { label: "Follow-up", to: "/user/leads?status=follow_up", icon: Clock3 },
            { label: "Converted", to: "/user/leads?status=converted", icon: BarChart3 },
            { label: "Not Interested", to: "/user/leads?status=not_interested", icon: X },
        ],
    },
];

function DashboardLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const [admin] = useState(() => getLoggedInAdmin());
    const isUser = admin?.role === "user";
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    if (isUser && !location.pathname.startsWith("/user/") && location.pathname !== "/settings") {
        return <Navigate to="/user/leads" replace />;
    }

    const handleLogout = async () => {
        await logoutAdmin();
        navigate("/login", { replace: true });
    };

    return (
        <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
            <Sidebar
                menuGroups={isUser ? userMenuGroups : menuGroups}
                collapsed={collapsed}
                mobileOpen={mobileOpen}
                onClose={() => setMobileOpen(false)}
                onLogout={handleLogout}
            />

            <div className="app-main">
                <Header
                    onMenu={() => setMobileOpen(true)}
                    onLogout={handleLogout}
                    onProfile={() => navigate("/settings")}
                />

                <main className="app-content">
                    <Outlet />
                </main>
            </div>

            <button
                type="button"
                className="collapse-button"
                onClick={() => setCollapsed((value) => !value)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
                {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
        </div>
    );
}

export default DashboardLayout;
