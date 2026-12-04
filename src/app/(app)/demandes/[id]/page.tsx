import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Card, Notice } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { archiveRequest, convertRequest } from "../actions";

export default async function DemandePage({ params, searchParams }: PageProps<"/demandes/[id]">) {
  const { id } = await params;
  const { erreur } = await searchParams;
  const { supabase } = await getUser();
  const { data: r } = await supabase.from("client_requests").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();
  const paths = (r.photo_paths ?? []) as string[];
  const { data: signed } = paths.length ? await supabase.storage.from("requests").createSignedUrls(paths, 3600) : { data: [] };
  const rows: [string, string | null][] = [
    ["Souhait", r.description], ["À garder", r.keep_elements], ["Dimensions", r.dimensions], ["Budget", r.budget],
    ["Contact", [r.client_email, r.client_phone].filter(Boolean).join(" · ") || null],
  ];
  return (
    <div className="space-y-6">
      <div>
        <Link href="/demandes" className="text-sm text-stone-500 hover:underline">← Demandes</Link>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Demande de {r.client_name}</h1>
        <p className="text-stone-500">Reçue le {new Date(r.created_at).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}</p>
      </div>
      {erreur === "quota" && <Notice tone="warning">Vous avez utilisé vos 3 projets gratuits : impossible de créer un nouveau projet.</Notice>}
      {erreur === "creation" && <Notice tone="error">Le projet n&apos;a pas pu être créé. Réessayez.</Notice>}
      <Card>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(signed ?? []).map((s, i) => s.signedUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={s.signedUrl} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />
          ))}
          {paths.length === 0 && <p className="col-span-full text-stone-500">Aucune photo.</p>}
        </div>
        <dl className="mt-4 divide-y divide-stone-100">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[140px_1fr]">
              <dt className="text-sm font-semibold text-stone-500">{k}</dt><dd className="whitespace-pre-line">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>
      {r.project_id ? (
        <Link href={`/projets/${r.project_id}`} className="font-semibold text-brand-700 underline">Voir le projet créé à partir de cette demande →</Link>
      ) : r.status === "nouvelle" ? (
        <div className="flex flex-col gap-3 sm:flex-row">
          <form action={convertRequest}><input type="hidden" name="id" value={r.id} />
            <Button type="submit" className="w-full text-lg">Créer le projet (1 crédit projet)</Button></form>
          <form action={archiveRequest}><input type="hidden" name="id" value={r.id} />
            <Button type="submit" variant="secondary" className="w-full">Archiver la demande</Button></form>
        </div>
      ) : null}
    </div>
  );
}
