import Link from "next/link";
import { Card } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { NewProjectForm } from "./NewProjectForm";

export default async function NewProjectPage() {
  const { supabase } = await getUser();
  const { data: quota } = await supabase.from("quotas").select("projects_used,projects_limit,plan").maybeSingle();
  const { data: company } = await supabase.from("companies").select("trade").maybeSingle();
  const left = quota ? quota.projects_limit - quota.projects_used : 0;
  return (
    <div className="space-y-6">
      <div>
        <Link href="/tableau-de-bord" className="text-sm text-stone-500 hover:underline">← Tableau de bord</Link>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Nouveau projet</h1>
        {quota?.plan === "gratuit" && left > 0 && (
          <p className="mt-1 text-stone-600">Il vous reste {left} projet{left > 1 ? "s" : ""} gratuit{left > 1 ? "s" : ""}.</p>
        )}
      </div>
      {left <= 0 ? (
        <Card>
          <h2 className="text-lg font-semibold">Vous avez utilisé vos 3 projets gratuits</h2>
          <p className="mt-2 text-stone-600">Merci d&apos;avoir testé Rénov&apos;IA ! Contactez-nous pour continuer à l&apos;utiliser.</p>
        </Card>
      ) : (
        <NewProjectForm sector={company?.trade ?? "mobilier"} />
      )}
    </div>
  );
}
