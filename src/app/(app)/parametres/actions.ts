"use server";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import { slugify } from "@/lib/slug";
import { getSector } from "@/lib/sectors";

export type SaveState = { ok?: boolean; error?: string };

function num(v: FormDataEntryValue | null, fallback: number, max: number) {
  const n = Number(String(v ?? "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(n, max);
}
function text(v: FormDataEntryValue | null, max = 200) {
  const s = String(v ?? "").trim().slice(0, max);
  return s.length ? s : null;
}

export async function saveCompany(_: SaveState, formData: FormData): Promise<SaveState> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Session expirée. Reconnectez-vous." };

  const name = text(formData.get("name"));
  if (!name) return { error: "Le nom de l'entreprise est obligatoire." };

  const payload: Record<string, unknown> = {
    name,
    trade: getSector(String(formData.get("trade") ?? "")).id,
    contact_name: text(formData.get("contact_name")),
    phone: text(formData.get("phone"), 40),
    email: text(formData.get("email")),
    address: text(formData.get("address"), 400),
    siret: text(formData.get("siret"), 20),
    hourly_rate: num(formData.get("hourly_rate"), 45, 1000),
    travel_fee: num(formData.get("travel_fee"), 0, 10000),
    margin_pct: num(formData.get("margin_pct"), 30, 500),
    vat_pct: num(formData.get("vat_pct"), 20, 100),
    updated_at: new Date().toISOString(),
  };

  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(logo.type)) return { error: "Le logo doit être une image PNG, JPG ou WebP." };
    if (logo.size > 2 * 1024 * 1024) return { error: "Le logo doit faire moins de 2 Mo." };
    const ext = logo.type.split("/")[1];
    const path = `${user.id}/entreprise/logo.${ext}`;
    const { error } = await supabase.storage.from("photos").upload(path, logo, { upsert: true, contentType: logo.type });
    if (error) return { error: "Le logo n'a pas pu être enregistré." };
    payload.logo_path = path;
  }

  const { data: current } = await supabase.from("companies").select("slug").maybeSingle();
  if (!current?.slug) payload.slug = slugify(name);

  const { error } = await supabase.from("companies").upsert({ owner_id: user.id, ...payload });
  if (error) return { error: "Enregistrement impossible. Réessayez." };
  revalidatePath("/", "layout");
  return { ok: true };
}
