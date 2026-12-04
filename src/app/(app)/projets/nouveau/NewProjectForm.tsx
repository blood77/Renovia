"use client";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { DictationButton } from "@/components/DictationButton";
import { Button, Card, Field, Input, Notice, Textarea } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { resizeImage } from "@/lib/projects/resize";
import { createProject, registerPhotos } from "../actions";
import { getSector } from "@/lib/sectors";

const MAX_PHOTOS = 6;

export function NewProjectForm({ sector }: { sector: string }) {
  const router = useRouter();
  const t = getSector(sector).texts;
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const addDictation = useCallback((txt: string) => setDescription((d) => (d ? `${d} ${txt}` : txt)), []);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = Array.from(list)
      .filter((f) => f.type.startsWith("image/"))
      .map((file) => ({ file, url: URL.createObjectURL(file) }));
    setPhotos((p) => [...p, ...next].slice(0, MAX_PHOTOS));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (photos.length === 0) return setError(`Ajoutez au moins une photo ${t.ofSubject}.`);
    const fd = new FormData(e.currentTarget);
    fd.set("description", description);
    setStep("Création du projet…");
    const res = await createProject(fd);
    if (res.error || !res.id) { setStep(null); return setError(res.error ?? "Erreur inconnue."); }

    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const uid = data.user?.id;
    const paths: string[] = [];
    for (let i = 0; i < photos.length; i++) {
      setStep(`Envoi des photos (${i + 1}/${photos.length})…`);
      try {
        const blob = await resizeImage(photos[i].file);
        const path = `${uid}/${res.id}/${crypto.randomUUID()}.jpg`;
        const { error: upErr } = await supabase.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
        if (!upErr) paths.push(path);
      } catch {
        // photo illisible : on continue avec les autres
      }
    }
    await registerPhotos(res.id, paths);
    if (paths.length < photos.length) {
      router.push(`/projets/${res.id}?photos=incompletes`);
    } else {
      router.push(`/projets/${res.id}`);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Card>
        <h2 className="mb-1 text-lg font-semibold">1. Photos {t.ofSubject}</h2>
        <p className="mb-4 text-sm text-stone-600">Une photo de face bien éclairée suffit. Ajoutez des détails si besoin ({MAX_PHOTOS} maximum).</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="button" onClick={() => cameraRef.current?.click()} className="text-lg">Prendre une photo</Button>
          <Button type="button" variant="secondary" onClick={() => galleryRef.current?.click()}>Choisir dans mes photos</Button>
        </div>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <input ref={galleryRef} data-testid="gallery" type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        {photos.length > 0 && (
          <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {photos.map((p, i) => (
              <li key={p.url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />
                <button type="button" aria-label="Retirer la photo" onClick={() => setPhotos((ps) => ps.filter((_, j) => j !== i))}
                  className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-white/90 text-sm font-bold shadow">×</button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold">2. La demande du client</h2>
        <div className="space-y-4">
          <Field label="Nom du projet *"><Input name="title" required placeholder={t.titlePlaceholder} /></Field>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-stone-800">Que souhaite le client ?</span>
              <DictationButton onText={addDictation} />
            </div>
            <Textarea name="description_view" value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder={t.descriptionPlaceholder} />
          </div>
          <Field label="Éléments à conserver" hint="Ce qui ne doit surtout pas changer.">
            <Input name="keep_elements" placeholder={t.keepPlaceholder} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={`${t.dimensionsLabel} (si connues)`}><Input name="dimensions" placeholder={t.dimensionsPlaceholder} /></Field>
            <Field label="Budget client min (€)"><Input name="budget_min" type="number" inputMode="numeric" min={0} /></Field>
            <Field label="Budget client max (€)"><Input name="budget_max" type="number" inputMode="numeric" min={0} /></Field>
          </div>
          <Field label="Contraintes particulières"><Input name="constraints" placeholder="Délai, accès, contraintes du client…" /></Field>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold">3. Le client (facultatif)</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Nom"><Input name="client_name" /></Field>
          <Field label="Email"><Input name="client_email" type="email" /></Field>
          <Field label="Téléphone"><Input name="client_phone" type="tel" /></Field>
        </div>
      </Card>

      <label className="flex items-start gap-3 text-sm text-stone-700">
        <input type="checkbox" name="photo_consent" className="mt-1 size-5 accent-brand-500" />
        <span>Mon client accepte que ses photos soient utilisées pour préparer ce projet. Elles restent privées et peuvent être supprimées à tout moment.</span>
      </label>

      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" disabled={!!step} className="w-full text-lg sm:w-auto">{step ?? "Créer le projet"}</Button>
    </form>
  );
}
