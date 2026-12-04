import Link from "next/link";
import { ButtonLink, Card, Notice } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { STATUS_LABELS } from "@/lib/projects/status";

const STATUSES: { id: string; label: string }[] = [
  { id: "brouillon", label: "Nouveaux" },
  { id: "propositions", label: "En cours" },
  { id: "envoye", label: "Propositions envoyées" },
  { id: "accepte", label: "Acceptées" },
  { id: "refuse", label: "Refusées" },
  { id: "termine", label: "Terminées" },
];

export default async function DashboardPage({ searchParams }: PageProps<"/tableau-de-bord">) {
  const { supprime } = await searchParams;
  const { supabase } = await getUser();
  const [{ data: company }, { data: quota }, { data: projects }] = await Promise.all([
    supabase.from("companies").select("name").maybeSingle(),
    supabase.from("quotas").select("*").maybeSingle(),
    supabase.from("projects").select("id,title,status,client_name,created_at").order("created_at", { ascending: false }).limit(20),
  ]);
  const counts = Object.fromEntries(STATUSES.map((s) => [s.id, 0]));
  for (const p of projects ?? []) {
    const key = p.status === "analyse" ? "propositions" : p.status;
    counts[key] = (counts[key] ?? 0) + 1;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-stone-500">Bonjour{company?.name ? `, ${company.name}` : ""}</p>
          <h1 className="text-3xl font-bold tracking-tight">Tableau de bord</h1>
        </div>
        <ButtonLink href="/projets/nouveau" className="text-lg">+ Nouveau projet</ButtonLink>
      </div>

      {supprime && <Notice tone="success">Le projet et ses photos ont été supprimés.</Notice>}
      {!company?.name && (
        <Notice tone="warning">
          Complétez d&apos;abord <Link className="font-semibold underline" href="/parametres">le profil de votre entreprise</Link> : il
          apparaîtra sur vos propositions commerciales.
        </Notice>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {STATUSES.map((s) => (
          <Card key={s.id} className="!p-4">
            <p className="text-3xl font-bold">{counts[s.id]}</p>
            <p className="text-sm text-stone-600">{s.label}</p>
          </Card>
        ))}
      </section>

      {quota && (
        <Card>
          <h2 className="font-semibold">{quota.plan === "gratuit" ? "Votre offre gratuite" : "Crédits du mois"}</h2>
          {quota.plan === "gratuit" && (
            <p className="mt-1 text-sm text-stone-600">L&apos;offre gratuite comprend 3 projets complets pour découvrir Rénov&apos;IA.</p>
          )}
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <Meter label="Projets" used={quota.projects_used} limit={quota.projects_limit} />
            <Meter label="Analyses IA" used={quota.analyses_used} limit={quota.analyses_limit} />
            <Meter label="Images générées" used={quota.images_used} limit={quota.images_limit} />
          </div>
        </Card>
      )}

      <Card>
        <h2 className="font-semibold">Derniers projets</h2>
        {projects && projects.length > 0 ? (
          <ul className="mt-3 divide-y divide-stone-100">
            {projects.map((p) => (
              <li key={p.id}>
                <Link href={`/projets/${p.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-brand-700">
                  <span>{p.title} {p.client_name && <span className="text-stone-500">· {p.client_name}</span>}</span>
                  <span className="text-sm text-stone-500">{STATUS_LABELS[p.status] ?? p.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-stone-600">Aucun projet pour l&apos;instant. Cliquez sur « Nouveau projet » pour commencer.</p>
        )}
      </Card>
    </div>
  );
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(limit, 1)) * 100));
  return (
    <div>
      <div className="flex justify-between text-sm"><span>{label}</span><span className="font-semibold">{used} / {limit}</span></div>
      <div className="mt-1.5 h-2.5 rounded-full bg-stone-100"><div className="h-2.5 rounded-full bg-brand-500" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
