import { NavLink, useNavigate } from "react-router-dom";
import { signOutPortal } from "../services/portalApi";
import { isAdminAdmission } from "../utils/validation";

export default function Navbar({ profile }) {
  const navigate = useNavigate();
  const isAdmin =
    profile?.role === "admin" && isAdminAdmission(profile?.admission_number);

  async function signOut() {
    await signOutPortal();
    navigate("/login");
  }

  return (
    <header className="topbar">
      <NavLink className="brand" to="/dashboard">
        <span className="brand-badge">DS</span>
        <span className="brand-text">
          <span className="brand-title">DATA SCIENCE AND ANALYTICS</span>
          <span className="brand-sub">DeKUT</span>
        </span>
      </NavLink>
      <nav>
        <NavLink to="/dashboard">Home</NavLink>
        <NavLink to="/timetable">Timetable</NavLink>
        <NavLink to="/assignments">Assignments</NavLink>
        <NavLink to="/materials">Materials</NavLink>
        <NavLink to="/announcements">Notices</NavLink>
        <NavLink to="/feedback">Write to Admin</NavLink>
        {isAdmin && <NavLink to="/admin">Admin</NavLink>}
      </nav>
      <div className="topbar-actions">
        <span className="role-chip" title={profile?.email}>
          {isAdmin ? "ADMIN" : "STUDENT"} · {profile?.admission_number}
        </span>
        <button className="button button-outline small" onClick={signOut}>
          Sign out
        </button>
      </div>
    </header>
  );
}
