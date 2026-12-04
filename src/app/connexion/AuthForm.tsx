"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Button, Field, Input, Notice } from "@/components/ui";
import { signIn, signUp, type AuthState } from "./actions";

export function AuthForm({ mode }: { mode: "connexion" | "inscription" }) {
  const isSignup = mode === "inscription";
  const [state, action, pending] = useActionState<AuthState, FormData>(isSignup ? signUp : signIn, {});
  return (
    <form action={action} className="space-y-5">
      <Field label="Email professionnel">
        <Input key={state.email} name="email" type="email" autoComplete="email" required placeholder="vous@atelier.fr" defaultValue={state.email} />
      </Field>
      <Field label="Mot de passe" hint={isSignup ? "8 caractères minimum." : undefined}>
        <Input name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} required minLength={isSignup ? 8 : undefined} />
      </Field>
      {isSignup && (
        <label className="flex items-start gap-3 text-sm text-stone-700">
          <input type="checkbox" name="consent" className="mt-1 size-5 accent-brand-500" />
          <span>
            J&apos;accepte que Rénov&apos;IA conserve mes données et les photos que j&apos;importe pour me fournir le service. Je
            peux supprimer mes projets à tout moment.
          </span>
        </label>
      )}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.info && <Notice tone="success">{state.info}</Notice>}
      <Button type="submit" disabled={pending} className="w-full text-lg">
        {pending ? "Un instant…" : isSignup ? "Créer mon compte" : "Me connecter"}
      </Button>
      <p className="text-center text-sm text-stone-600">
        {isSignup ? (
          <>Déjà un compte ? <Link className="font-semibold text-brand-700 underline" href="/connexion">Se connecter</Link></>
        ) : (
          <>Pas encore de compte ? <Link className="font-semibold text-brand-700 underline" href="/connexion?mode=inscription">Créer un compte</Link></>
        )}
      </p>
    </form>
  );
}
