import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

function kunciUntuk(email) {
  return email ? `batiklens:favorit-lokal:${email.toLowerCase()}` : "batiklens:favorit-lokal";
}

function baca(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

export default function useFavoritLokal() {
  const { user } = useAuth();
  const key = kunciUntuk(user?.email);
  const [ids, setIds] = useState(() => baca(key));

  useEffect(() => {
    setIds(baca(key));
  }, [key]);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      /* penyimpanan penuh atau diblokir: abaikan */
    }
  }, [key, ids]);

  const toggle = useCallback(
    (id) => setIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])),
    []
  );

  return { ids, toggle, ada: (id) => ids.includes(id) };
}