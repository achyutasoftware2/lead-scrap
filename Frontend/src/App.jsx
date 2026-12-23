
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";

import Login from "./pages/Login";
import ProtectedRoute from "./layouts/ProtectedRoute";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Leads = lazy(() => import("./pages/Leads"));
const InstituteForm = lazy(() => import("./pages/InstituteForm"));
const DashboardLayout = lazy(() => import("./layouts/DashboardLayout"));
const InstituteDetails = lazy(() => import("./pages/InstituteDetails"));
const Reports = lazy(() => import("./pages/Reports"));
const Settings = lazy(() => import("./pages/Settings"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Scraper = lazy(() => import("./pages/Scraper"));
const AdminUsers = lazy(() => import("./pages/AdminUsers"));
const UserLeads = lazy(() => import("./pages/UserLeads"));

function App() {
    return (
        <BrowserRouter>
            <Suspense fallback={<div className="loading-state">Loading application...</div>}>
                <Routes>

                <Route
                    path="/login"
                    element={<Login />}
                />

                <Route element={<ProtectedRoute />}>
                    <Route element={
                        <Suspense fallback={<div className="loading-state">Loading application...</div>}>
                            <DashboardLayout />
                        </Suspense>
                    }>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/leads" element={<Leads />} />
                        <Route path="/leads/new" element={<InstituteForm />} />
                        <Route path="/leads/:id" element={<InstituteDetails />} />
                        <Route path="/leads/:id/edit" element={<InstituteForm />} />
                        <Route path="/schools" element={<Leads key="schools" instituteType="school" title="Schools" />} />
                        <Route path="/colleges" element={<Leads key="colleges" instituteType="college" title="Colleges" />} />
                        <Route path="/coaching" element={<Leads key="coaching" instituteType="coaching" title="Coaching Institutes" />} />
                        <Route path="/leads/new-status" element={<Leads key="new-status" leadStatus="new" title="New Leads" />} />
                        <Route path="/leads/high-priority" element={<Leads key="high-priority" leadPriority="high" title="High Priority Leads" />} />
                        <Route path="/leads/contacted" element={<Leads key="contacted" leadStatus="contacted" title="Contacted Leads" />} />
                        <Route path="/leads/interested" element={<Leads key="interested" leadStatus="interested" title="Interested Leads" />} />
                        <Route path="/leads/follow-up" element={<Leads key="follow-up" leadStatus="follow_up" title="Follow-up Leads" />} />
                        <Route path="/leads/converted" element={<Leads key="converted" leadStatus="converted" title="Converted Leads" />} />
                        <Route path="/leads/not-interested" element={<Leads key="not-interested" leadStatus="not_interested" title="Not Interested Leads" />} />
                        <Route path="/reports" element={<Reports />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="/scraper" element={<Scraper />} />
                        <Route path="/users" element={<AdminUsers />} />
                        <Route path="/user/leads" element={<UserLeads />} />
                        <Route path="/404" element={<NotFound />} />
                    </Route>
                </Route>

                <Route
                    path="/"
                    element={<Navigate to="/login" replace />}
                />

                <Route
                    path="*"
                    element={
                        <Suspense fallback={<div className="loading-state">Loading...</div>}>
                            <NotFound />
                        </Suspense>
                    }
                />

                </Routes>
            </Suspense>
        </BrowserRouter>
    );
}

export default App;
