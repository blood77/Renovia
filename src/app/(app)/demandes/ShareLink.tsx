"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Card } from "@/components/ui";

export function ShareLink({ slug }: { slug: string | null }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOrigin(window.location.origin), []);
  if (!slug) {
    return (
      <Card>
        <p className="text-stone-700">Renseignez d&apos;abord <Link href="/parametres" className="font-semibold underline">le nom de votre entreprise</Link> pour obtenir votre lien de demande.</p>
      </Card>
    );
  }
  const url = `${origin}/demande/${slug}`;
  return (
    <Card className="bg-brand-50">
      <h2 className="font-semibold">Votre lien de demande</h2>
      <p className="mt-1 text-sm text-stone-600">
        Mettez-le sur votre site, votre page Facebook, vos annonces ou envoyez-le par SMS : vos clients y déposent photos et souhaits, et la demande arrive ici.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <code className="flex-1 truncate rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm">{url}</code>
        <Button type="button" variant="secondary" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); }}>
          {copied ? "Copié !" : "Copier le lien"}
        </Button>
      </div>
    </Card>
  );
}
