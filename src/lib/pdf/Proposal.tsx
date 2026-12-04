import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Idea } from "@/lib/ai/types";
import { getSector } from "@/lib/sectors";

export type PdfImage = { data: Buffer; format: "jpg" | "png" };
export type ProposalProps = {
  company: { name: string; contact_name: string | null; phone: string | null; email: string | null; address: string | null; siret: string | null };
  logo: PdfImage | null;
  project: { title: string; category?: string | null; client_name: string | null; client_email: string | null; client_phone: string | null };
  idea: Idea;
  before: PdfImage | null;
  after: PdfImage | null;
  price: { ht: number; vat: number; ttc: number; isRange: false } | { min: number; max: number; isRange: true };
  delay: string | null;
  date: string;
};

// Les polices standard du PDF ne gèrent pas les espaces fines : on formate nous-mêmes.
export const eurPdf = (v: number) =>
  `${Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} €`;

const BRAND = "#c2692b";
const s = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: "Helvetica", color: "#1f1a16", lineHeight: 1.4 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 },
  logo: { width: 60, height: 60, objectFit: "contain", marginRight: 10 },
  company: { fontSize: 9, color: "#57534e" },
  companyName: { fontSize: 14, lineHeight: 1.2, fontFamily: "Helvetica-Bold", color: "#1f1a16", marginBottom: 2 },
  kicker: { color: BRAND, fontFamily: "Helvetica-Bold", fontSize: 9, textTransform: "uppercase", letterSpacing: 1 },
  title: { fontSize: 22, lineHeight: 1.2, fontFamily: "Helvetica-Bold", marginTop: 4, marginBottom: 6 },
  muted: { color: "#78716c" },
  images: { flexDirection: "row", gap: 10, marginVertical: 14 },
  imgBox: { flex: 1 },
  img: { width: "100%", height: 190, objectFit: "contain", backgroundColor: "#f5f5f4", borderRadius: 6 },
  imgLabel: { fontSize: 8, fontFamily: "Helvetica-Bold", marginTop: 4, color: "#57534e", textAlign: "center" },
  h2: { fontSize: 12, fontFamily: "Helvetica-Bold", marginTop: 12, marginBottom: 4, color: BRAND },
  bullet: { flexDirection: "row", marginBottom: 2 },
  priceBox: { marginTop: 14, padding: 12, backgroundColor: "#fdf6ee", borderRadius: 6, borderLeftWidth: 3, borderLeftColor: BRAND },
  price: { fontSize: 18, lineHeight: 1.25, fontFamily: "Helvetica-Bold", color: "#8a441b", marginVertical: 2 },
  reserves: { marginTop: 14, fontSize: 8, color: "#57534e" },
  footer: { position: "absolute", bottom: 20, left: 36, right: 36, fontSize: 8, color: "#a8a29e", textAlign: "center" },
  cols: { flexDirection: "row", gap: 16 },
  col: { flex: 1 },
});

function Bullets({ items }: { items: string[] }) {
  return <View>{items.map((t, i) => <View key={i} style={s.bullet}><Text>•  </Text><Text style={{ flex: 1 }}>{t}</Text></View>)}</View>;
}

export function ProposalPdf(p: ProposalProps) {
  const c = p.company;
  const contact = [c.contact_name, c.phone, c.email].filter(Boolean).join(" · ");
  const client = [p.project.client_name, p.project.client_email, p.project.client_phone].filter(Boolean).join(" · ");
  return (
    <Document title={`${p.idea.name} — ${c.name}`} author={c.name} creator="Rénov'IA" language="fr">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            {p.logo && <Image src={p.logo} style={s.logo} />}
            <View>
              <Text style={s.companyName}>{c.name}</Text>
              {c.address && <Text style={s.company}>{c.address}</Text>}
              {contact && <Text style={s.company}>{contact}</Text>}
              {c.siret && <Text style={s.company}>SIRET {c.siret}</Text>}
            </View>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.muted}>Le {p.date}</Text>
            {client && <Text style={{ marginTop: 4 }}>Pour : {client}</Text>}
          </View>
        </View>

        <Text style={s.kicker}>Proposition de transformation · {p.project.title}</Text>
        <Text style={s.title}>{p.idea.name}</Text>
        <Text>{p.idea.description}</Text>

        {(p.before || p.after) && (
          <View style={s.images}>
            {p.before && (
              <View style={s.imgBox}>
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image src={p.before} style={s.img} />
                <Text style={s.imgLabel}>AUJOURD&apos;HUI</Text>
              </View>
            )}
            {p.after && (
              <View style={s.imgBox}>
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image src={p.after} style={s.img} />
                <Text style={s.imgLabel}>APRÈS TRANSFORMATION (visuel d&apos;illustration)</Text>
              </View>
            )}
          </View>
        )}

        <Text style={s.h2}>Ce que nous vous proposons</Text>
        <Text>{p.idea.principle}</Text>
        <Text style={{ marginTop: 4 }}>{p.idea.client_value}</Text>

        <View style={s.cols}>
          <View style={s.col}>
            <Text style={s.h2}>Travaux envisagés</Text>
            <Bullets items={p.idea.operations} />
          </View>
          <View style={s.col}>
            <Text style={s.h2}>Matériaux</Text>
            <Bullets items={p.idea.materials} />
            {p.idea.kept.length > 0 && (<><Text style={s.h2}>Conservé</Text><Bullets items={p.idea.kept} /></>)}
          </View>
        </View>

        <View style={s.priceBox} wrap={false}>
          {p.price.isRange ? (
            <>
              <Text style={s.muted}>Estimation indicative</Text>
              <Text style={s.price}>{eurPdf(p.price.min)} à {eurPdf(p.price.max)} HT</Text>
            </>
          ) : (
            <>
              <Text style={s.muted}>Prix proposé</Text>
              <Text style={s.price}>{eurPdf(p.price.ht)} HT</Text>
              <Text>soit {eurPdf(p.price.ttc)} TTC (TVA {p.price.vat} %)</Text>
            </>
          )}
          {p.delay && <Text style={{ marginTop: 4 }}>Délai indicatif : {p.delay}</Text>}
        </View>

        <View style={s.reserves} wrap={false}>
          <Text style={{ fontFamily: "Helvetica-Bold" }}>Conditions et réserves</Text>
          <Text>
            Cette proposition est indicative et ne constitue pas un devis. Le visuel « après transformation » est une illustration
            générée par intelligence artificielle : il aide à se projeter mais ne garantit pas l&apos;aspect exact du résultat final.
            La faisabilité, les matériaux et le prix définitif seront confirmés après examen {getSector(p.project.category).texts.ofSubject} par {c.name}, dans un devis
            établi sous sa responsabilité.
          </Text>
        </View>

        <Text style={s.footer} fixed>{c.name}{contact ? ` · ${contact}` : ""} · Proposition préparée avec Rénov&apos;IA</Text>
      </Page>
    </Document>
  );
}
