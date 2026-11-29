import { API_BASE } from "./client";

async function kirimAuth(path, payload) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Server backend tidak aktif. Jalankan backend terlebih dahulu.");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {}

  if (!res.ok) {
    let pesan = `Permintaan gagal (${res.status}).`;
    if (typeof data?.detail === "string") {
      pesan = data.detail;
    } else if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
      pesan = data.detail[0].msg;
    }
    throw new Error(pesan);
  }
  return data;
}

export function registerKolektor({ nama, email, password }) {
  return kirimAuth("/auth/register", { nama, email, password });
}

export function loginKolektor({ email, password }) {
  return kirimAuth("/auth/login", { email, password });
}
