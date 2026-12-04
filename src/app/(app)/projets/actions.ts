"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { getSector } from "@/lib/sectors";

function text(v: FormDataEntryValue | null, max = 2000) {
  const s = String(v ?? "").trim().slice(0, max);
  return s.length ? s : null;
}
function money(v: FormDataEntryValue | null) {
  const s = String(v ?? "").replace(",", ".").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 1_000_000) : null;
}

export type CreateResult = { id?: string; error?: string };

export async function createProject(formData: FormData): Promise<CreateResult> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Session expirée. Reconnectez-vous." };
  const title = text(formData.get("title"), 120);
  if (!title) return { error: "Donnez un nom au projet (par exemple « Commode de Mme Martin »)." };
  if (formData.get("photo_consent") !== "on") {
    return { error: "Confirmez que votre client accepte l'utilisation de ses photos." };
  }
  const { data: company } = await supabase.from("companies").select("trade").maybeSingle();
  const { data, error } = await supabase
    .from("projects")
    .insert({
      title,
      category: getSector(company?.trade).id,
      client_name: text(formData.get("client_name"), 120),
      client_email: text(formData.get("client_email"), 200),
      client_phone: text(formData.get("client_phone"), 40),
      description: text(formData.get("description"), 4000),
      dimensions: text(formData.get("dimensions"), 300),
      budget_min: money(formData.get("budget_min")),
      budget_max: money(formData.get("budget_max")),
      keep_elements: text(formData.get("keep_elements"), 1000),
      constraints: text(formData.get("constraints"), 1000),
      photo_consent: true,
    })
    .select("id")
    .single();
  if (error) {
    if (error.message.includes("quota_exceeded")) {
      return { error: "Vous avez utilisé vos 3 projets gratuits. Contactez-nous pour continuer avec Rénov'IA." };
    }
    return { error: "Le projet n'a pas pu être créé. Réessayez." };
  }
  revalidatePath("/tableau-de-bord");
  return { id: data.id };
}

/** Enregistre les photos déjà envoyées au stockage par le navigateur. */
export async function registerPhotos(projectId: string, paths: string[]) {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Session expirée." };
  const prefix = `${user.id}/${projectId}/`;
  const safe = paths.filter((p) => p.startsWith(prefix) && !p.includes("..")).slice(0, 10);
  if (safe.length === 0) return {};
  const { error } = await supabase
    .from("project_photos")
    .insert(safe.map((path) => ({ project_id: projectId, kind: "original", path })));
  if (error) return { error: "Les photos n'ont pas pu être enregistrées." };
  return {};
}

export async function deleteProject(formData: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/connexion");
  const id = String(formData.get("id") ?? "");
  const { data: photos } = await supabase.from("project_photos").select("path").eq("project_id", id);
  if (photos?.length) await supabase.storage.from("photos").remove(photos.map((p) => p.path));
  await supabase.from("projects").delete().eq("id", id);
  revalidatePath("/tableau-de-bord");
  redirect("/tableau-de-bord?supprime=1");
}

export async function setStatus(projectId: string, status: string) {
  const allowed = ["brouillon", "analyse", "propositions", "envoye", "accepte", "refuse", "termine"];
  if (!allowed.includes(status)) return;
  const { supabase, user } = await getUser();
  if (!user) return;
  await supabase.from("projects").update({ status, updated_at: new Date().toISOString() }).eq("id", projectId);
  revalidatePath(`/projets/${projectId}`);
  revalidatePath("/tableau-de-bord");
}
