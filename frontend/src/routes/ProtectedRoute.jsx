import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/admin/login"
        state={{
          from: location,
          reason: "Silakan masuk atau daftar akun Kolektor untuk membuka fitur ini. Mode tamu hanya dapat mengakses Studio Pindai.",
        }}
        replace
      />
    );
  }
  return <Outlet />;
}
