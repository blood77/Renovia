"use client";
import { useActionState } from "react";
import { Button, Card, Field, Input, Notice, Textarea, inputClass } from "@/components/ui";
import { saveCompany, type SaveState } from "./actions";
import { ACTIVE_SECTORS } from "@/lib/sectors";

export type Company = {
  name: string; trade: string; contact_name: string | null; phone: string | null; email: string | null; address: string | null;
  siret: string | null; hourly_rate: number; travel_fee: number; margin_pct: number; vat_pct: number;
};

export function CompanyForm({ company, logoUrl }: { company: Company; logoUrl: string | null }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveCompany, {});
  return (
    <form action={action} className="space-y-6">
      <Card>
        <h2 className="mb-4 text-lg font-semibold">Votre entreprise</h2>
        <p className="mb-5 text-sm text-stone-600">Ces informations apparaîtront sur vos propositions commerciales.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom de l'entreprise *"><Input name="name" defaultValue={company.name} required placeholder="Atelier Dupont" /></Field>
          <Field label="Votre métier *" hint="Adapte l'IA, vos formulaires et votre page de demande.">
            <select name="trade" defaultValue={company.trade} className={inputClass}>
              {ACTIVE_SECTORS.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.examples})</option>)}
            </select>
          </Field>
          <Field label="Votre nom"><Input name="contact_name" defaultValue={company.contact_name ?? ""} placeholder="Marie Dupont" /></Field>
          <Field label="Téléphone"><Input name="phone" type="tel" defaultValue={company.phone ?? ""} placeholder="06 12 34 56 78" /></Field>
          <Field label="Email de contact"><Input name="email" type="email" defaultValue={company.email ?? ""} /></Field>
          <Field label="SIRET"><Input name="siret" inputMode="numeric" defaultValue={company.siret ?? ""} /></Field>
          <Field label="Logo" hint="PNG, JPG ou WebP, 2 Mo maximum.">
            <div className="flex items-center gap-3">
              {logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="Logo actuel" className="size-12 rounded-lg border border-stone-200 object-contain" />
              )}
              <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="text-sm" />
            </div>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Adresse"><Textarea name="address" rows={2} defaultValue={company.address ?? ""} /></Field>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="mb-1 text-lg font-semibold">Vos tarifs</h2>
        <p className="mb-5 text-sm text-stone-600">Utilisés comme point de départ pour chaque estimation. Vous pourrez toujours les modifier projet par projet.</p>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Taux horaire (€ HT)"><Input name="hourly_rate" type="number" min={0} step="0.5" defaultValue={company.hourly_rate} /></Field>
          <Field label="Déplacement (€ HT)"><Input name="travel_fee" type="number" min={0} step="1" defaultValue={company.travel_fee} /></Field>
          <Field label="Marge cible (%)"><Input name="margin_pct" type="number" min={0} step="1" defaultValue={company.margin_pct} /></Field>
          <Field label="TVA (%)" hint="0 si non assujetti."><Input name="vat_pct" type="number" min={0} step="0.1" defaultValue={company.vat_pct} /></Field>
        </div>
      </Card>

      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && <Notice tone="success">Profil enregistré.</Notice>}
      <Button type="submit" disabled={pending} className="w-full sm:w-auto text-lg">{pending ? "Enregistrement…" : "Enregistrer"}</Button>
    </form>
  );
}
