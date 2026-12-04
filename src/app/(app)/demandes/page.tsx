import Link from "next/link";
import { Card } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { ShareLink } from "./ShareLink";

const LABEL: Record<string, string> = { nouvelle: "Nouvelle", convertie: "Projet créé", archivee: "Archivée" };

export default async function DemandesPage() {
  const { supabase } = await getUser();
  const [{ data: company }, { data: requests }] = await Promise.all([
    supabase.from("companies").select("slug,name").maybeSingle(),
    supabase.from("client_requests").select("id,client_name,description,status,created_at").order("created_at", { ascending: false }).limit(50),
  ]);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Demandes de vos clients</h1>
      <ShareLink slug={company?.slug ?? null} />
      <Card>
        {requests && requests.length > 0 ? (
          <ul className="divide-y divide-stone-100">
            {requests.map((r) => (
              <li key={r.id}>
                <Link href={`/demandes/${r.id}`} className="flex items-start justify-between gap-3 py-3 hover:text-brand-700">
                  <span>
                    <span className="font-semibold">{r.client_name}</span>
                    <span className="block text-sm text-stone-500">{r.description.slice(0, 90)}{r.description.length > 90 ? "…" : ""}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${r.status === "nouvelle" ? "bg-brand-100 text-brand-700" : "bg-stone-100 text-stone-600"}`}>
                    {LABEL[r.status]} · {new Date(r.created_at).toLocaleDateString("fr-FR")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-stone-600">Aucune demande pour l&apos;instant. Partagez votre lien pour en recevoir.</p>
        )}
      </Card>
    </div>
  );
}
