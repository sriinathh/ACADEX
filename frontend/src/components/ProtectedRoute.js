import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * ProtectedRoute component for role-based access control
 * @param {Array} allowedRoles - Array of role strings allowed to access this route
 * @param {React.ReactNode} children - Component to render if authorized
 */
export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, token, loading } = useAuth();

  // Show nothing while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <p>Loading...</p>
      </div>
    );
  }

  // Not logged in
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  // Check if user has required role
  if (allowedRoles.length > 0) {
    const hasRequiredRole = allowedRoles.some((role) =>
      user.roles?.includes(role)
    );

    if (!hasRequiredRole) {
      // If user has multiple roles, redirect to role select
      if (user.roles?.length > 1) {
        return <Navigate to="/role-select" replace />;
      }
      // Otherwise redirect to their home
      return <Navigate to={`/${user.roles?.[0]}/home`} replace />;
    }
  }

  // User is authorized, render children
  return children;
}
