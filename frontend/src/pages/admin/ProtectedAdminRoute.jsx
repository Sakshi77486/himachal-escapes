
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedAdminRoute() {
  const [authenticated, setAuthenticated] = useState(null);

  useEffect(() => {
    fetch("http://localhost:8000/api/admin/auth/me", {
      credentials: "include",
    })
      .then((res) => setAuthenticated(res.ok))
      .catch(() => setAuthenticated(false));
  }, []);

  if (authenticated === null) return <p>Checking authentication...</p>;

  return authenticated ? <Outlet /> : <Navigate to="/admin/login" replace />;
}
