import { Notice } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { CompanyForm, type Company } from "./CompanyForm";

export default async function ParametresPage({ searchParams }: PageProps<"/parametres">) {
  const { bienvenue } = await searchParams;
  const { supabase, user } = await getUser();
  const { data } = await supabase.from("companies").select("*").maybeSingle();
  const company: Company = {
    name: data?.name ?? "", trade: data?.trade ?? "mobilier", contact_name: data?.contact_name ?? null, phone: data?.phone ?? null,
    email: data?.email ?? user?.email ?? null, address: data?.address ?? null, siret: data?.siret ?? null,
    hourly_rate: Number(data?.hourly_rate ?? 45), travel_fee: Number(data?.travel_fee ?? 0),
    margin_pct: Number(data?.margin_pct ?? 30), vat_pct: Number(data?.vat_pct ?? 20),
  };
  let logoUrl: string | null = null;
  if (data?.logo_path) {
    const { data: signed } = await supabase.storage.from("photos").createSignedUrl(data.logo_path, 3600);
    logoUrl = signed?.signedUrl ?? null;
  }
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Mon entreprise</h1>
      {bienvenue && <Notice tone="success">Bienvenue sur Rénov&apos;IA ! Commencez par renseigner votre entreprise.</Notice>}
      <CompanyForm company={company} logoUrl={logoUrl} />
    </div>
  );
}
