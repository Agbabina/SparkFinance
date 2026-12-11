import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getCurrentUserRole, isAuthenticated } from "../lib/auth";

// Sends logged-out users to /login, then back here after they sign in.
export default function ProtectedRoute({ children, requiredRole }: { children: ReactNode; requiredRole?: string }) {
    const location = useLocation();

    if (!isAuthenticated()) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }
    if (requiredRole && getCurrentUserRole() !== requiredRole) {
        return <Navigate to="/dashboard" replace />;
    }
    return <>{children}</>;
}
