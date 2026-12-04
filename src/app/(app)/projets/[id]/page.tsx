import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Card, Notice } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { STATUS_LABELS } from "@/lib/projects/status";
import { deleteProject } from "../actions";

export default async function ProjectPage({ params, searchParams }: PageProps<"/projets/[id]">) {
  const { id } = await params;
  const { photos: photosFlag } = await searchParams;
  const { supabase } = await getUser();
  const { data: project } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
  if (!project) notFound();
  const { data: photos } = await supabase.from("project_photos").select("id,path,kind").eq("project_id", id).order("created_at");
  const originals = (photos ?? []).filter((p) => p.kind === "original");
  const { data: signed } = originals.length
    ? await supabase.storage.from("photos").createSignedUrls(originals.map((p) => p.path), 3600)
    : { data: [] };

  const budget =
    project.budget_min || project.budget_max
      ? `${project.budget_min ?? "?"} à ${project.budget_max ?? "?"} €`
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
          <span className="rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-700">{STATUS_LABELS[project.status] ?? project.status}</span>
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

      <Card>
        <h2 className="mb-3 font-semibold">Informations</h2>
        <dl className="divide-y divide-stone-100">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[180px_1fr]">
              <dt className="text-sm font-semibold text-stone-500">{k}</dt>
              <dd className="whitespace-pre-line">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card className="border-dashed">
        <h2 className="font-semibold">Analyse et idées de transformation</h2>
        <p className="mt-1 text-stone-600">Prochaine étape du développement : l&apos;IA analysera ces photos et proposera 3 transformations.</p>
      </Card>

      <form action={deleteProject}>
        <input type="hidden" name="id" value={project.id} />
        <Button variant="danger" type="submit">Supprimer ce projet et ses photos</Button>
      </form>
    </div>
  );
}
