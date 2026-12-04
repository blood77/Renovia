"use client";
import { useCallback, useRef, useState } from "react";
import { DictationButton } from "@/components/DictationButton";
import { Button, Field, Input, Notice, Textarea } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { resizeImage } from "@/lib/projects/resize";
import { getSector } from "@/lib/sectors";

const ERRORS: Record<string, string> = {
  consent_required: "Merci de cocher la case d'accord pour l'utilisation de vos photos.",
  missing_fields: "Indiquez votre nom et décrivez votre projet.",
  contact_required: "Indiquez un email ou un téléphone pour être recontacté.",
  too_many_requests: "Trop de demandes aujourd'hui pour cet artisan. Réessayez demain.",
  unknown_artisan: "Ce lien n'est plus valide.",
};

export function RequestForm({ slug, companyName, sector }: { slug: string; companyName: string; sector: string }) {
  const t = getSector(sector).texts;
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const addDictation = useCallback((txt: string) => setDescription((d) => (d ? `${d} ${txt}` : txt)), []);

  if (done) {
    return (
      <div className="py-6 text-center">
        <p className="text-4xl">✓</p>
        <h2 className="mt-2 text-xl font-bold">Demande envoyée !</h2>
        <p className="mt-2 text-stone-600">{companyName} a bien reçu vos photos et vous recontactera rapidement.</p>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    if (fd.get("website")) return setDone(true); // piège à robots
    if (photos.length === 0) return setError(`Ajoutez au moins une photo ${t.ofSubject}.`);
    setStep("Envoi de votre demande…");
    const supabase = createClient();
    const { data: id, error: rpcError } = await supabase.rpc("submit_client_request", {
      p_slug: slug,
      p_client_name: String(fd.get("client_name") ?? ""),
      p_client_email: String(fd.get("client_email") ?? ""),
      p_client_phone: String(fd.get("client_phone") ?? ""),
      p_description: description,
      p_keep: String(fd.get("keep") ?? ""),
      p_dimensions: String(fd.get("dimensions") ?? ""),
      p_budget: String(fd.get("budget") ?? ""),
      p_consent: fd.get("consent") === "on",
    });
    if (rpcError || !id) {
      setStep(null);
      const key = Object.keys(ERRORS).find((k) => rpcError?.message.includes(k));
      return setError(key ? ERRORS[key] : "L'envoi a échoué. Réessayez.");
    }
    const paths: string[] = [];
    for (let i = 0; i < photos.length; i++) {
      setStep(`Envoi des photos (${i + 1}/${photos.length})…`);
      try {
        const blob = await resizeImage(photos[i].file);
        const path = `${id}/${crypto.randomUUID()}.jpg`;
        const { error: upErr } = await supabase.storage.from("requests").upload(path, blob, { contentType: "image/jpeg" });
        if (!upErr) paths.push(path);
      } catch { /* photo illisible */ }
    }
    await supabase.rpc("attach_request_photos", { p_id: id, p_paths: paths });
    setDone(true);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-semibold">Photos {t.ofSubject} *</p>
        <Button type="button" onClick={() => fileRef.current?.click()} className="w-full sm:w-auto">Ajouter des photos</Button>
        <input ref={fileRef} data-testid="photos" type="file" accept="image/*" multiple hidden
          onChange={(e) => { const l = e.target.files; if (l) setPhotos((p) => [...p, ...Array.from(l).map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, 6)); e.target.value = ""; }} />
        {photos.length > 0 && (
          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {photos.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <li key={p.url}><img src={p.url} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-lg object-cover" /></li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold">Que souhaitez-vous ? *</span>
          <DictationButton onText={addDictation} />
        </div>
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} required
          placeholder={t.descriptionPlaceholder} />
      </div>
      <Field label="Ce que vous voulez garder"><Input name="keep" placeholder={t.keepPlaceholder} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`${t.dimensionsLabel} (si vous les connaissez)`}><Input name="dimensions" placeholder={t.dimensionsPlaceholder} /></Field>
        <Field label="Budget envisagé"><Input name="budget" placeholder="Ex. : 200 à 300 €" /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Votre nom *"><Input name="client_name" required /></Field>
        <Field label="Email"><Input name="client_email" type="email" /></Field>
        <Field label="Téléphone"><Input name="client_phone" type="tel" /></Field>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="flex items-start gap-3 text-sm text-stone-700">
        <input type="checkbox" name="consent" className="mt-1 size-5 accent-brand-500" />
        <span>J&apos;accepte que {companyName} utilise mes photos et mes coordonnées pour étudier mon projet et me recontacter. Elles ne seront pas utilisées à d&apos;autres fins.</span>
      </label>
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" disabled={!!step} className="w-full text-lg">{step ?? "Envoyer ma demande"}</Button>
    </form>
  );
}
