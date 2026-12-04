"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { getSector } from "@/lib/sectors";

export async function convertRequest(formData: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/connexion");
  const id = String(formData.get("id") ?? "");
  const { data: r } = await supabase.from("client_requests").select("*").eq("id", id).maybeSingle();
  if (!r) redirect("/demandes");
  if (r.project_id) redirect(`/projets/${r.project_id}`);

  const { data: company } = await supabase.from("companies").select("trade").maybeSingle();
  const { data: project, error } = await supabase.from("projects").insert({
    category: getSector(company?.trade).id,
    title: `Demande de ${r.client_name}`.slice(0, 120),
    client_name: r.client_name, client_email: r.client_email, client_phone: r.client_phone,
    description: r.description, keep_elements: r.keep_elements, dimensions: r.dimensions,
    constraints: r.budget ? `Budget indiqué par le client : ${r.budget}` : null,
    photo_consent: r.consent,
  }).select("id").single();
  if (error || !project) {
    redirect(`/demandes/${id}?erreur=${error?.message.includes("quota_exceeded") ? "quota" : "creation"}`);
  }

  // Copie des photos de la demande vers le dossier privé du projet.
  for (const path of r.photo_paths as string[]) {
    const { data: blob } = await supabase.storage.from("requests").download(path);
    if (!blob) continue;
    const dest = `${user.id}/${project.id}/${crypto.randomUUID()}.jpg`;
    const { error: upErr } = await supabase.storage.from("photos").upload(dest, blob, { contentType: blob.type || "image/jpeg" });
    if (!upErr) await supabase.from("project_photos").insert({ project_id: project.id, kind: "original", path: dest });
  }
  await supabase.from("client_requests").update({ status: "convertie", project_id: project.id }).eq("id", id);
  revalidatePath("/", "layout");
  redirect(`/projets/${project.id}`);
}

export async function archiveRequest(formData: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/connexion");
  const id = String(formData.get("id") ?? "");
  const { data: r } = await supabase.from("client_requests").select("photo_paths").eq("id", id).maybeSingle();
  if (r?.photo_paths?.length) await supabase.storage.from("requests").remove(r.photo_paths);
  await supabase.from("client_requests").update({ status: "archivee", photo_paths: [] }).eq("id", id);
  revalidatePath("/", "layout");
  redirect("/demandes");
}
