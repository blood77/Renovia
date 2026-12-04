"use client";
import { useTransition } from "react";
import { STATUS_LABELS } from "@/lib/projects/status";
import { setStatus } from "../actions";

export function StatusSelect({ projectId, status }: { projectId: string; status: string }) {
  const [pending, start] = useTransition();
  return (
    <select aria-label="Statut du projet" defaultValue={status} disabled={pending}
      onChange={(e) => start(() => setStatus(projectId, e.target.value))}
      className="rounded-full border-0 bg-brand-100 px-3 py-1.5 text-sm font-semibold text-brand-700 focus:ring-4 focus:ring-brand-100">
      {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  );
}
