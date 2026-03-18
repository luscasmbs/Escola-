import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getStoredUser, getToken, roleHome } from "../lib/auth";

export default function RequireAuth({ roles }) {
  const location = useLocation();
  const token = getToken();
  const user = getStoredUser();

  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  return <Outlet />;
}

