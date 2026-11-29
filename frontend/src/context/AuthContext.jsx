import { createContext, useCallback, useContext, useState } from "react";
import { loginAdmin as loginAdminApi } from "../api/admin";
import { loginKolektor, registerKolektor } from "../api/auth";

const KUNCI_AUTH = "batikmatch_auth_v1";
const AuthContext = createContext(null);

function bacaSesi() {
  try {
    const sesi = JSON.parse(localStorage.getItem(KUNCI_AUTH) || "null");
    // Sesi lama tanpa token atau token tiruan ("mock-...") tidak diterima: buang.
    if (sesi && (!sesi.token || String(sesi.token).startsWith("mock-"))) {
      localStorage.removeItem(KUNCI_AUTH);
      return null;
    }
    return sesi;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(bacaSesi);

  const simpan = useCallback((sesi) => {
    localStorage.setItem(KUNCI_AUTH, JSON.stringify(sesi));
    setUser(sesi);
    return sesi;
  }, []);

  /** Login admin lewat backend (POST /admin/login). Melempar Error berisi pesan dari server kalau gagal. */
  const loginAdmin = useCallback(
    async ({ username, password }) => {
      const hasil = await loginAdminApi(username, password);
      return simpan({
        email: hasil.username,
        username: hasil.username,
        nama: "Kurator Wastra",
        role: "admin",
        token: hasil.token,
      });
    },
    [simpan]
  );

  /** Login kolektor lewat backend (POST /auth/login). */
  const loginUser = useCallback(
    async ({ email, password }) => {
      const hasil = await loginKolektor({ email, password });
      return simpan({
        email: hasil.email,
        nama: hasil.nama,
        role: "user",
        token: hasil.token,
      });
    },
    [simpan]
  );

  /** Daftar akun kolektor baru lewat backend (POST /auth/register). */
  const registerUser = useCallback(
    async ({ nama, email, password }) => {
      const hasil = await registerKolektor({ nama, email, password });
      return simpan({
        email: hasil.email,
        nama: hasil.nama,
        role: "user",
        token: hasil.token,
      });
    },
    [simpan]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(KUNCI_AUTH);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || "guest",
        isAuthenticated: Boolean(user?.token),
        isAdmin: user?.role === "admin" && Boolean(user?.token),
        loginUser,
        registerUser,
        loginAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      user: null,
      role: "guest",
      isAuthenticated: false,
      isAdmin: false,
      loginUser: async () => null,
      registerUser: async () => null,
      loginAdmin: async () => null,
      logout: () => {},
    };
  }
  return ctx;
}