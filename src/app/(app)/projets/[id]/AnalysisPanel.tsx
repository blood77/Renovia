"use client";
import { useActionState } from "react";
import { Button, Card, Notice, Textarea } from "@/components/ui";
import type { Analysis } from "@/lib/ai/types";
import { runAnalysis, type AiState } from "./ai-actions";

export function AnalyzeButton({ projectId, label, withAnswers }: { projectId: string; label: string; withAnswers?: boolean }) {
  const [state, action, pending] = useActionState<AiState, FormData>(runAnalysis, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="projectId" value={projectId} />
      {withAnswers && (
        <Textarea name="answers" rows={3} placeholder="Vos réponses aux questions ci-dessus (dimensions, essence du bois, usage souhaité…)" />
      )}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Button type="submit" disabled={pending} variant={withAnswers ? "secondary" : "primary"} className={withAnswers ? "" : "text-lg"}>
        {pending ? "Analyse en cours (20 à 60 secondes)…" : label}
      </Button>
    </form>
  );
}

function List({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  return (
    <div className={`rounded-xl border p-4 ${tone}`}>
      <h3 className="mb-2 text-sm font-bold uppercase tracking-wide">{title}</h3>
      {items.length ? (
        <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>
      ) : <p className="text-sm opacity-70">Rien à signaler.</p>}
    </div>
  );
}

export function AnalysisView({ analysis, projectId }: { analysis: Analysis; projectId: string }) {
  return (
    <Card>
      <h2 className="text-xl font-bold">Analyse : {analysis.nature}</h2>
      <p className="mt-1 text-stone-600">{analysis.style} · {analysis.condition}</p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <List title="Ce que l'IA observe" items={analysis.observed} tone="border-emerald-200 bg-emerald-50 text-emerald-950" />
        <List title="Ce qu'elle suppose" items={analysis.assumed} tone="border-amber-200 bg-amber-50 text-amber-950" />
        <List title="Ce qu'elle ne sait pas" items={analysis.unknown} tone="border-stone-200 bg-stone-50 text-stone-800" />
      </div>
      {analysis.questions.length > 0 && (
        <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-4">
          <h3 className="font-semibold text-sky-950">Questions pour affiner les propositions</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-sky-950">{analysis.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
          <div className="mt-3">
            <AnalyzeButton projectId={projectId} label="Relancer l'analyse avec mes réponses (1 crédit)" withAnswers />
          </div>
        </div>
      )}
    </Card>
  );
}
