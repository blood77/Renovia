"use server";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import type { EstimateData } from "@/lib/estimate/calc";

export async function saveEstimate(input: {
  projectId: string; ideaId: string; data: EstimateData; finalPrice: number | null; delay: string;
}): Promise<{ error?: string; ok?: boolean }> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Session expirée. Reconnectez-vous." };
  const { data: idea } = await supabase.from("ideas").select("id,project_id").eq("id", input.ideaId).maybeSingle();
  if (!idea || idea.project_id !== input.projectId) return { error: "Idée introuvable." };
  const clean: EstimateData = {
    lines: input.data.lines.slice(0, 50).map((l) => ({
      kind: (["materiau", "consommable", "frais"] as const).includes(l.kind) ? l.kind : "materiau",
      label: String(l.label ?? "").slice(0, 200), qty: Number(l.qty) || 0, unit: Number(l.unit) || 0,
    })),
    hours: Number(input.data.hours) || 0, hourly_rate: Number(input.data.hourly_rate) || 0,
    travel: Number(input.data.travel) || 0, margin_pct: Number(input.data.margin_pct) || 0, vat_pct: Number(input.data.vat_pct) || 0,
  };
  const { error } = await supabase.from("estimates").upsert(
    { project_id: input.projectId, idea_id: input.ideaId, lines: clean, final_price: input.finalPrice,
      delay_text: input.delay.slice(0, 200) || null, updated_at: new Date().toISOString() },
    { onConflict: "idea_id" },
  );
  if (error) return { error: "Enregistrement impossible. Réessayez." };
  await supabase.from("ideas").update({ selected: false }).eq("project_id", input.projectId);
  await supabase.from("ideas").update({ selected: true }).eq("id", input.ideaId);
  revalidatePath(`/projets/${input.projectId}`);
  return { ok: true };
}
