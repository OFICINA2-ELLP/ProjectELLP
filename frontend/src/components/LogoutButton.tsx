"use client";

import { useState } from "react";
import { LOGIN_PATH } from "@/lib/session";

export default function LogoutButton() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function logout() {
    setPending(true);
    setFailed(false);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error(`logout: ${response.status}`);
      // Navegação completa: descarta o estado da página e o cache do roteador.
      window.location.assign(LOGIN_PATH);
    } catch {
      // Sem confirmar o logout o cookie continua válido, então não fingimos que saiu.
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {failed && (
        <span role="alert" className="text-sm font-medium text-rose-700">
          Não foi possível sair. Tente de novo.
        </span>
      )}
      <button
        type="button"
        onClick={logout}
        disabled={pending}
        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-60"
      >
        {pending ? "Saindo…" : "Sair"}
      </button>
    </div>
  );
}
