import type { Metadata } from "next";
import Link from "next/link";
import { chargerMoniteurs } from "@/lib/examens-serveur";
import { exigerSecretariat } from "@/lib/session";
import FormulaireExamen from "../FormulaireExamen";

export const metadata: Metadata = { title: "Nouvel examen · Double Commande" };

export default async function PageNouvelExamen() {
  await exigerSecretariat();
  const moniteurs = await chargerMoniteurs();

  return (
    <>
      <div className="titre-page">
        <h1>Nouvel examen</h1>
        <Link href="/examens" className="lien-bouton">
          Retour
        </Link>
      </div>
      <section className="carte">
        <FormulaireExamen moniteurs={moniteurs} />
      </section>
    </>
  );
}
