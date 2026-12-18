import React, { useEffect, useState, useRef } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context.jsx";
import { api } from "../api.js";
import Icon from "./Icon.jsx";
import { ORG } from "../org.js";
import { ThemeToggle } from "../theme.jsx";
import LangToggle from "./LangToggle.jsx";
import QuickSearch from "./QuickSearch.jsx";
import { isAdmin as isAdminUser } from '../roles.js';

/** Case categories, shown as sub-menus of Risk Escalations (slugs match server/terms.js MODULES) */
export const CASE_MODULES = [
  {
    slug: "heightened-monitoring",
    name: "Heightened Monitoring",
    short: "HM",
    icon: "📡",
  },
  { slug: "red-flag", name: "Red Flag", short: "RF", icon: "🚩" },
  { slug: "sar", name: "Suspicious Activity Report", short: "SAR", icon: "🕵️" },
];

/** Report sub-menus (pages in pages/Reports.jsx) */
export const REPORTS = [
  { slug: "wwg", name: "WWG" },
  { slug: "daily-edd", name: "Daily EDD" },
  { slug: "monthly", name: "Monthly" },
  { slug: "quarterly", name: "Quarterly" },
];

export const initials = (n = "") =>
  n
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

/* remembered open/closed state of the menu groups (per browser; optional) */
const GROUPS_KEY = "sentinel.nav.groups";
const readGroups = () => {
  try {
    return JSON.parse(localStorage.getItem(GROUPS_KEY)) || {};
  } catch {
    return {};
  }
};
const saveGroups = (g) => {
  try {
    localStorage.setItem(GROUPS_KEY, JSON.stringify(g));
  } catch {
    /* storage unavailable */
  }
};

/** Collapsible menu group: label navigates, chevron toggles. The active group is always open. */
function NavGroup({
  id,
  to,
  icon,
  label,
  active,
  badge, // only while collapsed: the sub-menus carry their own
  pinnedBadge, // always
  open,
  onToggle,
  children,
}) {
  const expanded = active || open;
  return (
    <div className={`nav-group ${expanded ? "open" : ""}`}>
      <div className={`nav-item nav-parent ${active ? "active" : ""}`}>
        <NavLink to={to} end className="nav-link" id={id}>
          <Icon name={icon} className="nav-icon" />
          <span className="nav-text">{label}</span>
          {!expanded && badge}
          {pinnedBadge}
        </NavLink>
        {!active && (
          <button
            type="button"
            className="nav-toggle"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-label={`${expanded ? "Collapse" : "Expand"} ${label}`}
          >
            <Icon name="chevron" />
          </button>
        )}
      </div>
      {expanded && <div className="nav-sub">{children}</div>}
    </div>
  );
}

const Sub = ({ to, id, children, end }) => (
  <NavLink to={to} end={end} className="nav-item" id={id}>
    {children}
  </NavLink>
);

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  // phones / tablets: the menu is a slide-out drawer opened from the top bar
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => setNavOpen(false), [pathname]);
  useEffect(() => {
    if (!navOpen) return;
    const k = (e) => e.key === "Escape" && setNavOpen(false);
    document.addEventListener("keydown", k);
    document.body.classList.add("nav-locked");
    return () => {
      document.removeEventListener("keydown", k);
      document.body.classList.remove("nav-locked");
    };
  }, [navOpen]);
  // the page body scrolls, not the window: start each page at the top, and focus it so the keyboard can scroll it
  const mainRef = useRef(null);
  useEffect(() => {
    const el = mainRef.current;
    el.scrollTop = 0;
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, [pathname]);
  const inEdd = pathname.startsWith("/edd");
  const inCases = pathname.startsWith("/cases");
  const inReports = pathname.startsWith("/reports");
  const isAdmin = isAdminUser(user);
  const [groups, setGroups] = useState(readGroups);
  const toggle = (g) =>
    setGroups((s) => {
      const n = { ...s, [g]: !s[g] };
      saveGroups(n);
      return n;
    });

  const [cc, setCc] = useState({});
  useEffect(() => {
    const load = () =>
      api("/cases/counts")
        .then(setCc)
        .catch(() => {});
    load();
    window.addEventListener("cases:changed", load);
    return () => window.removeEventListener("cases:changed", load);
  }, [pathname]);
  // officers: their active cases · admins: unassigned (All Cases) and active cases per category
  // blue badges count only cases the user has not seen yet (cleared by opening the menu page or the case)
  const n = (k) =>
    (isAdmin
      ? k === "all"
        ? cc.all?.unassigned_new
        : cc[k]?.active_new
      : cc[k]?.mine_new) || 0;
  const title = (k) =>
    isAdmin
      ? k === "all"
        ? "New unassigned cases"
        : "New or updated cases"
      : "New or updated cases assigned to you";
  // escalation managers: cases waiting for their recommendation (orange badge next to Risk Escalations)
  const escBadge = (user.escalation_manager && cc.all?.awaiting_my_rec) || 0;
  const Count = ({ k }) =>
    n(k) > 0 ? (
      <span className="nav-count" title={title(k)}>
        {n(k)}
      </span>
    ) : null;

  return (
    <div className={`shell ${navOpen ? "nav-open" : ""}`}>
      <header className="topbar">
        <button
          type="button"
          className="btn btn-ghost icon-btn topbar-menu"
          id="btn-menu"
          onClick={() => setNavOpen(true)}
          aria-label="Open menu"
          aria-expanded={navOpen}
          aria-controls="sidebar"
        >
          <Icon name="menu" />
        </button>
        <div className="brand topbar-brand">
          <div className="brand-logo">{ORG.initial}</div>
          <div>
            <h2>{ORG.company}</h2>
            <small>{ORG.department}</small>
          </div>
        </div>
        <QuickSearch />
      </header>
      <div
        className="nav-backdrop"
        onClick={() => setNavOpen(false)}
        aria-hidden="true"
      />
      <aside className="sidebar" id="sidebar">
        <button
          type="button"
          className="btn btn-ghost icon-btn sidebar-close"
          id="btn-menu-close"
          onClick={() => setNavOpen(false)}
          aria-label="Close menu"
        >
          <Icon name="close" />
        </button>
        <div className="brand">
          <div className="brand-logo">{ORG.initial}</div>
          <div>
            <h2>{ORG.company}</h2>
            <small>{ORG.department}</small>
          </div>
        </div>

        <nav className="nav-scroll" aria-label="Main">
          <NavLink to="/dashboard" className="nav-item" id="nav-dashboard">
            <Icon name="grid" className="nav-icon" />
            <span className="nav-text">Dashboard</span>
          </NavLink>
          <div className="nav-label">Modules</div>
          <NavLink to="/quick-search" className="nav-item" id="nav-quick-search">
            <Icon name="search" className="nav-icon" />
            <span className="nav-text">Quick Search</span>
          </NavLink>
          <NavLink to="/screenings" className="nav-item" id="nav-screenings">
            <Icon name="scan" className="nav-icon" />
            <span className="nav-text">Screenings</span>
          </NavLink>
          <NavGroup
            id="nav-cases"
            to="/cases"
            icon="folder"
            label="Risk Escalations"
            active={inCases}
            open={groups.cases}
            onToggle={() => toggle("cases")}
            badge={!isAdmin && <Count k="all" />}
            pinnedBadge={
              <>
                {escBadge > 0 && (
                  <span
                    className="nav-count warn"
                    title="Escalated to you, waiting for your recommendation"
                  >
                    ↑{escBadge}
                  </span>
                )}
                {isAdmin && <Count k="all" />}
              </>
            }
          >
            {!isAdmin && (
              <Sub to="/cases/mine" id="nav-cases-mine">
                <span className="nav-text">My Risk Escalations</span>
                {cc.all?.mine_working_new > 0 && (
                  <span
                    className="nav-count"
                    title="New or updated cases for you to work on"
                  >
                    {cc.all.mine_working_new}
                  </span>
                )}
              </Sub>
            )}
            {CASE_MODULES.map((m) => (
              <Sub key={m.slug} to={`/cases/${m.slug}`} id={`nav-${m.slug}`}>
                <span className="nav-text" title={m.name}>
                  {m.name.length > 22 ? m.short : m.name}
                </span>
                <Count k={m.slug} />
              </Sub>
            ))}
            <Sub to="/cases/block" id="nav-block">
              <span className="nav-text">Block</span>
            </Sub>
          </NavGroup>
          <NavGroup
            id="nav-edd"
            to="/edd/master"
            icon="shield"
            label="Enhanced Due Diligence"
            active={inEdd}
            open={groups.edd}
            onToggle={() => toggle("edd")}
          >
            <Sub to="/edd/master" id="nav-edd-master">
              Master Data
            </Sub>
            <Sub to="/edd/approval" id="nav-edd-approval">
              Management Approval
            </Sub>
          </NavGroup>
          <NavGroup
            id="nav-reports"
            to="/reports"
            icon="chart"
            label="Reports"
            active={inReports}
            open={groups.reports}
            onToggle={() => toggle("reports")}
          >
            {REPORTS.map((r) => (
              <Sub
                key={r.slug}
                to={`/reports/${r.slug}`}
                id={`nav-report-${r.slug}`}
              >
                {r.name}
              </Sub>
            ))}
          </NavGroup>

          {isAdmin && (
            <>
              <div className="nav-label">Administration</div>
              <NavLink to="/users" className="nav-item" id="nav-users">
                <Icon name="users" className="nav-icon" />
                <span className="nav-text">Team & Users</span>
              </NavLink>
            </>
          )}
          <div className="nav-label">Reference</div>
          <NavLink to="/glossary" className="nav-item" id="nav-glossary">
            <Icon name="book" className="nav-icon" />
            <span className="nav-text">Glossary</span>
          </NavLink>
        </nav>

        <div className="sidebar-foot">
          <div className="avatar">{initials(user.name)}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="foot-name">{user.name}</div>
            <div className="muted" style={{ fontSize: 12 }}>
              {user.title || user.role}
            </div>
          </div>
          <LangToggle />
          <ThemeToggle />
          <button
            className="btn btn-sm btn-ghost icon-btn"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            id="btn-logout"
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <main className="main" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
