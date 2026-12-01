"use client";

import { useSearchParams } from "next/navigation";
import { LOGIN_MESSAGES, isLoginReason } from "@/lib/session";

/** Aviso na tela de login quando o usuário foi mandado de volta (sessão expirada, API fora). */
export default function SessionNotice() {
  const motivo = useSearchParams().get("motivo");
  if (!isLoginReason(motivo)) return null;

  return (
    <p
      role="alert"
      className="mb-4 rounded-lg bg-amber-100 px-3 py-2 text-sm font-medium text-amber-900"
    >
      {LOGIN_MESSAGES[motivo]}
    </p>
  );
}
