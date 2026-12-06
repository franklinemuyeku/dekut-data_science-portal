import { NavLink, useNavigate } from "react-router-dom";
import { signOutPortal } from "../services/portalApi";
import { isAdminIdentity } from "../utils/validation";

export default function Navbar({ profile }) {
  const navigate = useNavigate();
  const isMainAdmin =
    profile?.role === "admin" && isAdminIdentity(profile?.email, profile?.admission_number);

  async function signOut() {
    await signOutPortal();
    navigate("/login");
  }

  return (
    <header className="topbar">
      <NavLink className="brand" to={isMainAdmin ? "/admin" : "/dashboard"}>
        <span className="brand-badge">DSA</span>
        <span className="brand-text">
          <span className="brand-title">DATA SCIENCE AND ANALYTICS PORTAL</span>
          <span className="brand-sub">DeKUT · STUDENT PORTAL</span>
        </span>
      </NavLink>
      <nav>
        <NavLink to="/dashboard">Home</NavLink>
        <NavLink to="/timetable">Timetable</NavLink>
        <NavLink to="/assignments">Assignments</NavLink>
        <NavLink to="/materials">Materials</NavLink>
        <NavLink to="/announcements">Notices</NavLink>
        <NavLink to="/feedback">Write to Admin</NavLink>
        {isMainAdmin && <NavLink to="/admin">Admin</NavLink>}
      </nav>
      <div className="topbar-actions">
        <span className="role-chip" title={profile?.email}>
          {isMainAdmin ? "ADMIN" : "STUDENT"} · {profile?.admission_number}
        </span>
        <button className="button button-outline small" onClick={signOut}>
          Sign out
        </button>
      </div>
    </header>
  );
}
