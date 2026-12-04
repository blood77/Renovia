"use server";
import { revalidatePath } from "next/cache";
import { getAI, AIError, type Idea } from "@/lib/ai";
import { getUser } from "@/lib/supabase/server";

export type AiState = { error?: string; ok?: boolean };

async function toBase64(blob: Blob) {
  return Buffer.from(await blob.arrayBuffer()).toString("base64");
}

export async function runAnalysis(_: AiState, formData: FormData): Promise<AiState> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Session expirée. Reconnectez-vous." };
  const projectId = String(formData.get("projectId") ?? "");
  const answers = String(formData.get("answers") ?? "").trim().slice(0, 2000) || null;

  const { data: project } = await supabase.from("projects").select("*").eq("id", projectId).maybeSingle();
  if (!project) return { error: "Projet introuvable." };
  const { data: photos } = await supabase
    .from("project_photos").select("path").eq("project_id", projectId).eq("kind", "original").order("created_at").limit(4);
  if (!photos?.length) return { error: "Ajoutez au moins une photo avant de lancer l'analyse." };
  const { data: company } = await supabase.from("companies").select("hourly_rate").maybeSingle();

  const images = [];
  for (const p of photos) {
    const { data } = await supabase.storage.from("photos").download(p.path);
    if (data) images.push({ mimeType: data.type || "image/jpeg", base64: await toBase64(data) });
  }
  if (!images.length) return { error: "Les photos n'ont pas pu être lues." };

  // 1 crédit d'analyse, consommé AVANT l'appel et remboursé en cas d'échec.
  const { error: creditError } = await supabase.rpc("consume_credit", { kind: "analysis" });
  if (creditError) {
    return { error: creditError.message.includes("quota_exceeded")
      ? "Vous avez utilisé toutes vos analyses gratuites." : "Impossible de vérifier vos crédits. Réessayez." };
  }

  const previousAnswers = (project.analysis as { answers?: string } | null)?.answers;
  const allAnswers = [previousAnswers, answers].filter(Boolean).join("\n") || null;
  try {
    const out = await getAI().analyze({
      images,
      description: project.description,
      keepElements: project.keep_elements,
      dimensions: project.dimensions,
      budgetMin: project.budget_min,
      budgetMax: project.budget_max,
      constraints: project.constraints,
      answers: allAnswers,
      hourlyRate: Number(company?.hourly_rate ?? 45),
    });
    await supabase.from("ideas").delete().eq("project_id", projectId);
    const { error: insErr } = await supabase.from("ideas").insert(
      out.ideas.map((idea: Idea, i: number) => ({ project_id: projectId, position: i, data: idea })),
    );
    if (insErr) throw new AIError(insErr.message, "Les idées n'ont pas pu être enregistrées.");
    await supabase.from("projects").update({
      analysis: { ...out.analysis, answers: allAnswers, model: out.model, at: new Date().toISOString() },
      status: project.status === "brouillon" || project.status === "analyse" ? "propositions" : project.status,
      updated_at: new Date().toISOString(),
    }).eq("id", projectId);
  } catch (e) {
    await supabase.rpc("refund_credit", { kind: "analysis" });
    console.error("[analyse]", e);
    return { error: e instanceof AIError ? e.userMessage : "L'analyse a échoué. Votre crédit a été rendu, réessayez." };
  }
  revalidatePath(`/projets/${projectId}`);
  return { ok: true };
}
