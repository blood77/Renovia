import { Card, Logo } from "@/components/ui";

export default function ConfigurationPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-5 py-10">
      <Logo />
      <Card>
        <h1 className="text-xl font-bold">Application pas encore reliée à sa base de données</h1>
        <p className="mt-3 text-stone-600">
          Rénov&apos;IA a besoin de deux réglages (adresse et clé publique Supabase) pour fonctionner. Ils se renseignent dans
          les variables d&apos;environnement de l&apos;hébergement : <code>NEXT_PUBLIC_SUPABASE_URL</code> et{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
        </p>
      </Card>
    </main>
  );
}
