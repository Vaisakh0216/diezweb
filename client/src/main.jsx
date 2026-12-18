import React from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useParams,
} from "react-router-dom";
import "./index.css";
import { applyTheme } from "./theme.jsx";
import { startI18n } from "./i18n.js";

applyTheme();
import { AuthProvider, ToastProvider, useAuth } from "./context.jsx";
import Layout from "./components/Layout.jsx";
import AiAgent from "./components/AiAgent.jsx";
import Login from "./pages/Login.jsx";
import Users from "./pages/Users.jsx";
import EddOverview from "./pages/EddOverview.jsx";
import MyCases from "./pages/MyCases.jsx";
import BulkUpload from "./pages/BulkUpload.jsx";
import MasterData from "./pages/MasterData.jsx";
import ManagementApproval from "./pages/ManagementApproval.jsx";
import Cases from "./pages/Cases.jsx";
import Block from "./pages/Block.jsx";
import Glossary from "./pages/Glossary.jsx";
import QuickSearchPage from "./pages/QuickSearchPage.jsx";
import Screenings from "./pages/Screenings.jsx";
import Reports from "./pages/Reports.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import { isAdmin as isAdminUser } from './roles.js';

function Protected({ children, admin }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="empty">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && !isAdminUser(user)) return <Navigate to="/edd" replace />;
  return children;
}

/** My Work is for officers; admins work from Master Data */
function OfficerOnly({ children }) {
  const { user } = useAuth();
  return isAdminUser(user) ? (
    <Navigate to="/edd/master" replace />
  ) : (
    children
  );
}

/** Old /module/:slug links (bookmarks) now live under /cases/:slug */
function LegacyModuleRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/cases/${slug}`} replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <Protected>
            <Layout />
            <AiAgent />
          </Protected>
        }
      >
        <Route index element={<Navigate to="/edd" replace />} />
        <Route path="/edd" element={<Navigate to="/edd/master" replace />} />
        {/* EDD's menu has Master Data and Management Approval; Overview, My Work and Bulk Upload are out of the menu but still open by address */}
        <Route path="/edd/overview" element={<EddOverview />} />
        <Route
          path="/edd/cases"
          element={
            <OfficerOnly>
              <MyCases />
            </OfficerOnly>
          }
        />
        <Route path="/edd/upload" element={<BulkUpload />} />
        <Route path="/edd/master" element={<MasterData />} />
        <Route path="/edd/approval" element={<ManagementApproval />} />
        <Route
          path="/users"
          element={
            <Protected admin>
              <Users />
            </Protected>
          }
        />
        <Route path="/quick-search" element={<QuickSearchPage />} />
        <Route path="/screenings" element={<Screenings />} />
        <Route path="/cases" element={<Cases />} />
        {/* the True Match menu was retired: those cases are under Red Flag */}
        <Route path="/cases/true-match" element={<Navigate to="/cases/red-flag" replace />} />
        <Route path="/cases/block" element={<Block />} />
        <Route path="/cases/:view" element={<Cases />} />
        <Route path="/module/:slug" element={<LegacyModuleRedirect />} />
        <Route path="/glossary" element={<Glossary />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/reports/:report" element={<Reports />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

startI18n();

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <ToastProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ToastProvider>
  </BrowserRouter>
);
