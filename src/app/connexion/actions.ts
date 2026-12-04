"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; info?: string; email?: string };

function translate(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Email ou mot de passe incorrect.";
  if (m.includes("already registered") || m.includes("already exists")) return "Un compte existe déjà avec cet email. Connectez-vous.";
  if (m.includes("email not confirmed")) return "Votre email n'est pas encore confirmé. Ouvrez le lien reçu par email.";
  if (m.includes("password")) return "Le mot de passe doit contenir au moins 8 caractères.";
  if (m.includes("rate limit")) return "Trop de tentatives. Réessayez dans quelques minutes.";
  return "Une erreur est survenue. Réessayez.";
}

export async function signIn(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Indiquez votre email et votre mot de passe.", email };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: translate(error.message), email };
  redirect("/tableau-de-bord");
}

export async function signUp(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const consent = formData.get("consent") === "on";
  if (!email || !password) return { error: "Indiquez votre email et un mot de passe.", email };
  if (password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères.", email };
  if (!consent) return { error: "Merci d'accepter les conditions d'utilisation pour créer votre compte.", email };
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });
  if (error) return { error: translate(error.message), email };
  if (!data.session) {
    return { info: "Compte créé. Ouvrez l'email que nous venons d'envoyer pour confirmer votre adresse, puis connectez-vous." };
  }
  redirect("/parametres?bienvenue=1");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
