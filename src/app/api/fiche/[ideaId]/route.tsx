import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse, type NextRequest } from "next/server";
import { normalizeIdea } from "@/lib/ai/normalize";
import { compute, withVat, type EstimateData } from "@/lib/estimate/calc";
import { ProposalPdf, type PdfImage } from "@/lib/pdf/Proposal";
import { getUser } from "@/lib/supabase/server";

export const maxDuration = 60;

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/fiche/[ideaId]">) {
  const { ideaId } = await ctx.params;
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ error: "non connecté" }, { status: 401 });

  const { data: ideaRow } = await supabase.from("ideas").select("id,project_id,data").eq("id", ideaId).maybeSingle();
  if (!ideaRow) return NextResponse.json({ error: "introuvable" }, { status: 404 });
  const idea = normalizeIdea(ideaRow.data);
  const [{ data: project }, { data: company }, { data: estimate }, { data: photos }] = await Promise.all([
    supabase.from("projects").select("*").eq("id", ideaRow.project_id).single(),
    supabase.from("companies").select("*").maybeSingle(),
    supabase.from("estimates").select("*").eq("idea_id", ideaId).maybeSingle(),
    supabase.from("project_photos").select("path,kind,idea_id,created_at").eq("project_id", ideaRow.project_id).order("created_at"),
  ]);
  if (!project) return NextResponse.json({ error: "introuvable" }, { status: 404 });

  async function load(path: string | null | undefined): Promise<PdfImage | null> {
    if (!path) return null;
    const { data } = await supabase.storage.from("photos").download(path);
    if (!data) return null;
    const type = data.type || "";
    const format = type.includes("png") ? "png" : type.includes("jpeg") || type.includes("jpg") ? "jpg" : null;
    if (!format) return null; // formats non gérés par le PDF (webp) : ignorés
    return { data: Buffer.from(await data.arrayBuffer()), format };
  }
  const original = photos?.find((p) => p.kind === "original")?.path;
  const generated = photos?.filter((p) => p.kind === "generated" && p.idea_id === ideaId).at(-1)?.path;
  const [logo, before, after] = await Promise.all([load(company?.logo_path), load(original), load(generated)]);

  const hourly = Number(company?.hourly_rate ?? 45);
  const margin = Number(company?.margin_pct ?? 30);
  const est = estimate?.lines as EstimateData | undefined;
  let price;
  if (est?.lines) {
    const ht = estimate?.final_price != null ? Number(estimate.final_price) : compute(est).suggested;
    price = { ht, vat: est.vat_pct, ttc: withVat(ht, est.vat_pct), isRange: false as const };
  } else {
    const k = 1 + margin / 100;
    price = {
      min: idea.materials_cost_min * k + idea.labor_hours_min * hourly,
      max: idea.materials_cost_max * k + idea.labor_hours_max * hourly,
      isRange: true as const,
    };
  }

  const pdf = await renderToBuffer(
    <ProposalPdf
      company={{
        name: company?.name || "Votre artisan", contact_name: company?.contact_name ?? null, phone: company?.phone ?? null,
        email: company?.email ?? null, address: company?.address ?? null, siret: company?.siret ?? null,
      }}
      logo={logo}
      project={project}
      idea={idea}
      before={before}
      after={after}
      price={price}
      delay={estimate?.delay_text ?? null}
      date={new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
    />,
  );
  const filename = `Proposition - ${idea.name}`.replace(/[^\p{L}\p{N} _-]/gu, "").slice(0, 80) + ".pdf";
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
