"use client";
import { Button, Card } from "@/components/ui";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Card>
      <h1 className="text-xl font-bold">Oups, cette page n&apos;a pas pu s&apos;afficher</h1>
      <p className="mt-2 text-stone-600">Réessayez. Si le problème continue, envoyez ce code à l&apos;assistance : <code>{error.digest ?? "inconnu"}</code></p>
      <div className="mt-4 flex gap-2">
        <Button onClick={reset}>Réessayer</Button>
        <a href="/tableau-de-bord" className="inline-flex min-h-12 items-center rounded-xl px-5 font-semibold text-stone-700 hover:bg-stone-100">Tableau de bord</a>
      </div>
    </Card>
  );
}
