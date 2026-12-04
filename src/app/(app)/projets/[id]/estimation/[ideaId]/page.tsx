import Link from "next/link";
import { notFound } from "next/navigation";
import { normalizeIdea } from "@/lib/ai/normalize";
import type { EstimateData } from "@/lib/estimate/calc";
import { getUser } from "@/lib/supabase/server";
import { Calculator } from "./Calculator";

export default async function EstimationPage({ params }: PageProps<"/projets/[id]/estimation/[ideaId]">) {
  const { id, ideaId } = await params;
  const { supabase } = await getUser();
  const [{ data: project }, { data: ideaRow }, { data: company }, { data: existing }] = await Promise.all([
    supabase.from("projects").select("id,title").eq("id", id).maybeSingle(),
    supabase.from("ideas").select("id,data,project_id").eq("id", ideaId).maybeSingle(),
    supabase.from("companies").select("hourly_rate,travel_fee,margin_pct,vat_pct").maybeSingle(),
    supabase.from("estimates").select("*").eq("idea_id", ideaId).maybeSingle(),
  ]);
  if (!project || !ideaRow || ideaRow.project_id !== id) notFound();
  const idea = normalizeIdea(ideaRow.data);

  const initial: EstimateData = (existing?.lines as EstimateData | undefined)?.lines
    ? (existing!.lines as EstimateData)
    : {
        lines: [
          { kind: "materiau", label: `Matériaux (estimation IA : ${idea.materials.join(", ")})`.slice(0, 200), qty: 1,
            unit: Math.round((idea.materials_cost_min + idea.materials_cost_max) / 2) },
        ],
        hours: Math.round(((idea.labor_hours_min + idea.labor_hours_max) / 2) * 2) / 2,
        hourly_rate: Number(company?.hourly_rate ?? 45),
        travel: Number(company?.travel_fee ?? 0),
        margin_pct: Number(company?.margin_pct ?? 30),
        vat_pct: Number(company?.vat_pct ?? 20),
      };

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/projets/${id}`} className="text-sm text-stone-500 hover:underline">← {project.title}</Link>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Estimation : {idea.name}</h1>
        <p className="mt-1 text-stone-600">
          Point de départ proposé par l&apos;IA, à ajuster avec vos prix fournisseurs et votre temps réel.
        </p>
      </div>
      <Calculator projectId={id} ideaId={ideaId} initial={initial}
        initialFinal={existing?.final_price != null ? Number(existing.final_price) : null} initialDelay={existing?.delay_text ?? ""} />
    </div>
  );
}
