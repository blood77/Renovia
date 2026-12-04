import { ButtonLink, Logo } from "@/components/ui";

const steps = [
  { n: "1", t: "Photographiez le projet", d: "Depuis votre téléphone, en quelques secondes." },
  { n: "2", t: "Recevez 3 idées chiffrées", d: "Rafraîchir, transformer ou changer de fonction, avec les opérations et un budget indicatif." },
  { n: "3", t: "Montrez l'avant / après", d: "Un visuel fidèle à ce que votre client possède, que vous pouvez retoucher." },
  { n: "4", t: "Envoyez une fiche pro", d: "Une proposition commerciale en PDF, à vos couleurs, prête à signer." },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <Logo />
        <ButtonLink href="/connexion" variant="secondary">Se connecter</ButtonLink>
      </header>

      <section className="mx-auto w-full max-w-5xl px-5 pb-12 pt-6 sm:pt-12">
        <p className="mb-3 inline-block rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-700">
          Pour les artisans : meubles, cuisines, jardins et extérieurs
        </p>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          Montrez à vos clients ce que leur meuble, leur cuisine ou leur jardin pourrait devenir.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-stone-600">
          Rénov&apos;IA transforme une simple photo en idées de transformation, en visuels avant / après, en estimation et en
          proposition commerciale. Vous vendez la prestation, l&apos;IA vous fait gagner du temps.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/connexion?mode=inscription" className="text-lg">Créer mon compte gratuit</ButtonLink>
          <ButtonLink href="/connexion" variant="secondary">J&apos;ai déjà un compte</ButtonLink>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-5xl gap-4 px-5 pb-16 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s) => (
          <div key={s.n} className="rounded-2xl border border-stone-200 bg-white p-5">
            <span className="grid size-9 place-items-center rounded-full bg-brand-50 font-bold text-brand-700">{s.n}</span>
            <h2 className="mt-3 font-semibold">{s.t}</h2>
            <p className="mt-1 text-sm text-stone-600">{s.d}</p>
          </div>
        ))}
      </section>

      <footer className="mt-auto border-t border-stone-200 px-5 py-6 text-center text-sm text-stone-500">
        Les visuels et estimations de Rénov&apos;IA sont indicatifs. Le devis définitif reste sous la responsabilité du professionnel.
      </footer>
    </main>
  );
}
