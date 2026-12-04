"use server";
import { revalidatePath } from "next/cache";
import { getAI, AIError, type Idea } from "@/lib/ai";
import { getUser } from "@/lib/supabase/server";
import { normalizeIdea } from "@/lib/ai/normalize";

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

const STRUCTURE_RULES =
  " STRICT RULES: keep exactly the same piece of furniture with the same structure: same overall shape and proportions, " +
  "same number of drawers and doors, same arrangement of drawers (same rows and columns), same panel divisions, same mouldings, " +
  "same feet and base, same handles in the same positions unless the instruction explicitly changes them. " +
  "Keep the same camera angle, framing, lighting and background. Only change colors, finishes and materials as described. " +
  "Photorealistic, professional product photo quality.";

/** Génère (ou retouche) le visuel d'une idée. 1 crédit image par appel. */
export async function generateVisual(_: AiState, formData: FormData): Promise<AiState> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Session expirée. Reconnectez-vous." };
  const ideaId = String(formData.get("ideaId") ?? "");
  const retouch = String(formData.get("retouch") ?? "").trim().slice(0, 600);
  const baseId = String(formData.get("basePhotoId") ?? "");

  const { data: idea } = await supabase.from("ideas").select("id,project_id,data").eq("id", ideaId).maybeSingle();
  if (!idea) return { error: "Idée introuvable." };
  const ideaData = normalizeIdea(idea.data);

  // Photo d'origine (toujours envoyée) + version à retoucher (si retouche).
  const { data: orig } = await supabase.from("project_photos").select("path")
    .eq("project_id", idea.project_id).eq("kind", "original").order("created_at").limit(1).maybeSingle();
  if (!orig) return { error: "Aucune photo de départ." };
  let basePath: string | null = null;
  if (retouch && baseId) {
    const { data } = await supabase.from("project_photos").select("path").eq("id", baseId).eq("idea_id", ideaId).maybeSingle();
    basePath = data?.path ?? null;
  }
  const load = async (path: string) => {
    const { data } = await supabase.storage.from("photos").download(path);
    return data ? { mimeType: data.type || "image/jpeg", base64: await toBase64(data) } : null;
  };
  const original = await load(orig.path);
  if (!original) return { error: "La photo de départ n'a pas pu être lue." };
  const current = basePath ? await load(basePath) : null;

  const images = current ? [original, current] : [original];
  const instruction = current
    ? `Image 1 is the ORIGINAL photo of the client's real furniture. Image 2 is the current proposed transformation. ` +
      `Create a new version of image 2 applying this instruction, written in French by a furniture craftsman: "${retouch}". ` +
      `When the instruction says to keep, conserve or "garder" an element, it means: make that element look exactly as it does in the ORIGINAL photo (image 1). ` +
      `Change nothing else from image 2.${STRUCTURE_RULES}`
    : retouch
      ? `Edit this photo of a client's furniture following this instruction, written in French by a furniture craftsman: "${retouch}".${STRUCTURE_RULES}`
      : `${ideaData.image_instruction}${STRUCTURE_RULES}`;

  const { error: creditError } = await supabase.rpc("consume_credit", { kind: "image" });
  if (creditError) {
    return { error: creditError.message.includes("quota_exceeded")
      ? "Vous avez utilisé toutes vos images gratuites." : "Impossible de vérifier vos crédits. Réessayez." };
  }
  try {
    const out = await getAI().editImage({ images, instruction });
    const ext = out.mimeType.includes("png") ? "png" : out.mimeType.includes("webp") ? "webp" : "jpg";
    const path = `${user.id}/${idea.project_id}/gen-${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("photos")
      .upload(path, Buffer.from(out.base64, "base64"), { contentType: out.mimeType });
    if (upErr) throw new AIError(upErr.message, "L'image générée n'a pas pu être enregistrée.");
    await supabase.from("project_photos").insert({
      project_id: idea.project_id, kind: "generated", path, idea_id: ideaId, instruction: retouch || ideaData.name,
    });
  } catch (e) {
    await supabase.rpc("refund_credit", { kind: "image" });
    console.error("[image]", e);
    return { error: e instanceof AIError ? e.userMessage : "La génération a échoué. Votre crédit a été rendu, réessayez." };
  }
  revalidatePath(`/projets/${idea.project_id}`);
  return { ok: true };
}
