import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card, Logo } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { RequestForm } from "./RequestForm";
import { getSector } from "@/lib/sectors";

async function getCompany(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_company", { p_slug: slug });
  return data as { name: string; contact_name: string | null; trade?: string } | null;
}

export async function generateMetadata({ params }: PageProps<"/demande/[slug]">): Promise<Metadata> {
  const company = await getCompany((await params).slug);
  return { title: company ? `Votre projet de transformation — ${company.name}` : "Demande de projet", robots: { index: false } };
}

export default async function DemandePage({ params }: PageProps<"/demande/[slug]">) {
  const { slug } = await params;
  const company = await getCompany(slug);
  if (!company) notFound();
  const t = getSector(company.trade).texts;
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">{company.name}</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">{t.publicTitle}</h1>
      <p className="mt-2 text-stone-600">
        Envoyez une ou plusieurs photos et dites-nous ce que vous aimeriez. {company.contact_name ?? company.name} vous
        recontactera avec des idées de transformation et une estimation.
      </p>
      <Card className="mt-6"><RequestForm slug={slug} companyName={company.name} sector={getSector(company.trade).id} /></Card>
      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-stone-400">Service proposé avec <Logo className="scale-75" /></p>
    </main>
  );
}
