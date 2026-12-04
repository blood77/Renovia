import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Card, Notice } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { deleteProject } from "../actions";
import { StatusSelect } from "./StatusSelect";
import type { Analysis } from "@/lib/ai/types";
import { normalizeAnalysis, normalizeIdea } from "@/lib/ai/normalize";
import { AnalysisView, AnalyzeButton } from "./AnalysisPanel";
import { IdeaCard } from "./IdeaCard";
import { VisualPanel, type Visual } from "./VisualPanel";
import { getSector } from "@/lib/sectors";

export const maxDuration = 200;

export default async function ProjectPage({ params, searchParams }: PageProps<"/projets/[id]">) {
  const { id } = await params;
  const { photos: photosFlag } = await searchParams;
  const { supabase } = await getUser();
  const { data: project } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
  if (!project) notFound();
  const { data: photos } = await supabase.from("project_photos").select("id,path,kind,idea_id,instruction").eq("project_id", id).order("created_at");
  const originals = (photos ?? []).filter((p) => p.kind === "original");
  const generated = (photos ?? []).filter((p) => p.kind === "generated").reverse(); // plus récentes d'abord
  const { data: genSigned } = generated.length
    ? await supabase.storage.from("photos").createSignedUrls(generated.map((p) => p.path), 3600)
    : { data: [] };
  const visualsByIdea = new Map<string, Visual[]>();
  generated.forEach((g, i) => {
    const url = genSigned?.[i]?.signedUrl;
    if (!url || !g.idea_id) return;
    visualsByIdea.set(g.idea_id, [...(visualsByIdea.get(g.idea_id) ?? []), { id: g.id, url, instruction: g.instruction }]);
  });
  const { data: signed } = originals.length
    ? await supabase.storage.from("photos").createSignedUrls(originals.map((p) => p.path), 3600)
    : { data: [] };

  const [{ data: ideas }, { data: company }, { data: estimates }] = await Promise.all([
    supabase.from("ideas").select("id,data,position,selected").eq("project_id", id).order("position"),
    supabase.from("companies").select("hourly_rate,margin_pct,name,contact_name,phone").maybeSingle(),
    supabase.from("estimates").select("idea_id,final_price").eq("project_id", id),
  ]);
  const finalByIdea = new Map((estimates ?? []).map((e) => [e.idea_id, e.final_price != null ? Number(e.final_price) : null]));
  const analysis: Analysis | null = project.analysis ? normalizeAnalysis(project.analysis) : null;
  const budget =
    project.budget_min && project.budget_max ? `${project.budget_min} à ${project.budget_max} €`
    : project.budget_max ? `Jusqu'à ${project.budget_max} €`
    : project.budget_min ? `À partir de ${project.budget_min} €`
    : null;
  const rows: [string, string | null][] = [
    ["Demande", project.description],
    ["À conserver", project.keep_elements],
    ["Dimensions", project.dimensions],
    ["Budget du client", budget],
    ["Contraintes", project.constraints],
    ["Client", [project.client_name, project.client_email, project.client_phone].filter(Boolean).join(" · ") || null],
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link href="/tableau-de-bord" className="text-sm text-stone-500 hover:underline">← Tableau de bord</Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight">{project.title}</h1>
          <StatusSelect projectId={project.id} status={project.status} />
        </div>
      </div>
      {photosFlag === "incompletes" && <Notice tone="warning">Certaines photos n&apos;ont pas pu être envoyées. Vous pourrez en ajouter plus tard.</Notice>}

      <Card>
        <h2 className="mb-3 font-semibold">Photos</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(signed ?? []).map((s, i) => s.signedUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={s.signedUrl} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />
          ))}
        </div>
      </Card>

      {rows.some(([, v]) => v) && <Card>
        <h2 className="mb-3 font-semibold">Informations</h2>
        <dl className="divide-y divide-stone-100">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[180px_1fr]">
              <dt className="text-sm font-semibold text-stone-500">{k}</dt>
              <dd className="whitespace-pre-line">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>}

      {analysis ? (
        <>
          <AnalysisView analysis={analysis} projectId={project.id} />
          <section className="space-y-4">
            <h2 className="text-2xl font-bold">3 idées de transformation</h2>
            <div className="grid gap-4 lg:grid-cols-3">
              {(ideas ?? []).map((row, i) => (
                <IdeaCard key={row.id} idea={normalizeIdea(row.data)} index={i}
                  hourlyRate={Number(company?.hourly_rate ?? 45)} marginPct={Number(company?.margin_pct ?? 30)}
                  pdfHref={`/api/fiche/${row.id}`}
                  mailHref={mailto(project, company?.name ?? "", normalizeIdea(row.data).name)}
                  estimateHref={`/projets/${project.id}/estimation/${row.id}`} finalPrice={finalByIdea.get(row.id) ?? null} selected={row.selected}
                  visual={<VisualPanel ideaId={row.id} originalUrl={signed?.[0]?.signedUrl ?? null} visuals={visualsByIdea.get(row.id) ?? []} />} />
              ))}
            </div>
            <AnalyzeButton projectId={project.id} label="Remplacer par 3 nouvelles idées (1 crédit)" withAnswers={false} />
          </section>
        </>
      ) : (
        <Card>
          <h2 className="text-lg font-semibold">Analyse et idées de transformation</h2>
          <p className="mb-4 mt-1 text-stone-600">
            L&apos;IA va étudier les photos, distinguer ce qu&apos;elle voit de ce qu&apos;elle suppose, puis proposer 3 transformations chiffrées.
          </p>
          <AnalyzeButton projectId={project.id} label="Lancer l'analyse IA (1 crédit)" />
        </Card>
      )}

      <form action={deleteProject}>
        <input type="hidden" name="id" value={project.id} />
        <Button variant="danger" type="submit">Supprimer ce projet et ses photos</Button>
      </form>
    </div>
  );
}

function mailto(project: { client_email: string | null; client_name: string | null; title: string; category?: string | null }, companyName: string, ideaName: string) {
  const subject = `Proposition de transformation : ${ideaName}`;
  const body = [
    `Bonjour${project.client_name ? ` ${project.client_name}` : ""},`,
    "",
    `Suite à votre demande, voici une proposition de transformation pour ${getSector(project.category).texts.yourSubject} : « ${ideaName} ».`,
    "Vous trouverez en pièce jointe la fiche avec le visuel avant / après, les travaux envisagés et l'estimation.",
    "",
    "Le visuel est une illustration pour vous aider à vous projeter. Je reste à votre disposition pour en discuter ou ajuster le projet.",
    "",
    "Bien cordialement,",
    companyName,
  ].join("\n");
  return `mailto:${encodeURIComponent(project.client_email ?? "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
