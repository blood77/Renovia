import Link from "next/link";
import { Card, Logo, Notice } from "@/components/ui";
import { AuthForm } from "./AuthForm";

export default async function ConnexionPage({ searchParams }: PageProps<"/connexion">) {
  const params = await searchParams;
  const mode = params.mode === "inscription" ? "inscription" : "connexion";
  const confirmError = params.erreur === "confirmation";
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 py-10">
      <Link href="/"><Logo /></Link>
      <Card>
        <h1 className="mb-1 text-2xl font-bold">{mode === "inscription" ? "Créer votre compte" : "Connexion"}</h1>
        <p className="mb-6 text-stone-600">
          {mode === "inscription" ? "Gratuit pendant la phase de test." : "Retrouvez vos projets."}
        </p>
        {confirmError && (
          <div className="mb-4"><Notice tone="error">Le lien de confirmation n&apos;est plus valide. Connectez-vous ou recréez votre compte.</Notice></div>
        )}
        <AuthForm key={mode} mode={mode} />
      </Card>
    </main>
  );
}
