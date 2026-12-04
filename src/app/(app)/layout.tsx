import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { signOut } from "@/app/connexion/actions";

const nav = [
  { href: "/tableau-de-bord", label: "Tableau de bord" },
  { href: "/parametres", label: "Mon entreprise" },
];

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { user } = await getUser();
  if (!user) redirect("/connexion");
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <Link href="/tableau-de-bord"><Logo /></Link>
          <nav className="flex items-center gap-1 text-sm font-medium">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-stone-700 hover:bg-stone-100">{n.label}</Link>
            ))}
            <form action={signOut}>
              <button className="rounded-lg px-3 py-2 text-stone-500 hover:bg-stone-100" type="submit">Déconnexion</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">{children}</main>
    </div>
  );
}
