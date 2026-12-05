import { Navigate } from "react-router-dom";
import { isAdminAdmission } from "../utils/validation";

export default function ProtectedRoute({
  session,
  profile,
  adminOnly = false,
  children
}) {
  if (!session || !profile) {
    return <Navigate to="/login" replace />;
  }
  const hasAdminAccess =
    profile.role === "admin" && isAdminAdmission(profile.admission_number);
  if (adminOnly && !hasAdminAccess) return <Navigate to="/dashboard" replace />;
  return children;
}
