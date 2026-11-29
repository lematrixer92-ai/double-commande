import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { chargerExamen, chargerMoniteurs } from "@/lib/examens-serveur";
import { exigerSecretariat } from "@/lib/session";
import FormulaireExamen from "../FormulaireExamen";

export const metadata: Metadata = { title: "Modifier un examen · Double Commande" };

export default async function PageExamen({ params }: { params: Promise<{ id: string }> }) {
  await exigerSecretariat();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [examen, moniteurs] = await Promise.all([chargerExamen(id), chargerMoniteurs()]);
  if (!examen) notFound();

  return (
    <>
      <div className="titre-page">
        <h1>Modifier l&apos;examen</h1>
        <Link href="/examens" className="lien-bouton">
          Retour
        </Link>
      </div>
      <section className="carte">
        <FormulaireExamen examen={examen} moniteurs={moniteurs} />
      </section>
    </>
  );
}
