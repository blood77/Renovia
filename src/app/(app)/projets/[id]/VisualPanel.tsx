"use client";
import { useActionState, useState } from "react";
import { BeforeAfter } from "@/components/BeforeAfter";
import { Button, Input, Notice } from "@/components/ui";
import { generateVisual, type AiState } from "./ai-actions";

export type Visual = { id: string; url: string; instruction: string | null };

export function VisualPanel({ ideaId, originalUrl, visuals }: { ideaId: string; originalUrl: string | null; visuals: Visual[] }) {
  const [state, action, pending] = useActionState<AiState, FormData>(generateVisual, {});
  const [selected, setSelected] = useState(0); // 0 = la plus récente
  const current = visuals[selected];

  return (
    <div className="space-y-3">
      {current && originalUrl ? (
        <>
          <BeforeAfter before={originalUrl} after={current.url} alt="Visuel" />
          {visuals.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {visuals.map((v, i) => (
                <button key={v.id} type="button" onClick={() => setSelected(i)} title={v.instruction ?? ""}
                  className={`shrink-0 overflow-hidden rounded-lg border-2 ${i === selected ? "border-brand-500" : "border-transparent"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={v.url} alt={`Version ${visuals.length - i}`} className="size-14 object-cover" />
                </button>
              ))}
            </div>
          )}
          <p className="text-xs text-stone-500">Image d&apos;illustration générée par IA : elle ne garantit pas le résultat final réalisable.</p>
        </>
      ) : null}

      <form action={action} className="space-y-2">
        <input type="hidden" name="ideaId" value={ideaId} />
        {current && (
          <>
            <input type="hidden" name="basePhotoId" value={current.id} />
            <Input name="retouch" placeholder="Retoucher : « éclaircis le bois », « poignées noires »…" />
          </>
        )}
        {state.error && <Notice tone="error">{state.error}</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending} variant={current ? "secondary" : "primary"}>
            {pending ? "Création de l'image (15 à 40 s)…" : current ? "Appliquer la retouche (1 crédit)" : "Voir le résultat en image (1 crédit)"}
          </Button>
        </div>
      </form>
      {current && (
        <form action={action}>
          <input type="hidden" name="ideaId" value={ideaId} />
          <button type="submit" disabled={pending} className="text-sm font-semibold text-brand-700 underline disabled:opacity-50">
            Régénérer une nouvelle version depuis la photo d&apos;origine (1 crédit)
          </button>
        </form>
      )}
    </div>
  );
}
