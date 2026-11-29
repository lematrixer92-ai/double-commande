import type { Metadata } from "next";
import Link from "next/link";
import PageLarge from "@/components/PageLarge";
import { exigerSecretariat } from "@/lib/session";
import FormulaireDossier from "../FormulaireDossier";

export const metadata: Metadata = { title: "Nouveau dossier · Double Commande" };

export default async function PageNouveauDossier() {
  await exigerSecretariat();

  return (
    <>
      <PageLarge taille="moyenne" />
      <div className="titre-page">
        <h1>Nouveau dossier d&apos;élève</h1>
        <Link href="/dossiers" className="lien-bouton">
          Retour
        </Link>
      </div>
      <section className="carte">
        <p>
          Tu obtiens un lien à envoyer à l&apos;élève (SMS, WhatsApp, e-mail). Avec ce
          lien, il prend en photo ses documents, sans créer de compte.
        </p>
        <FormulaireDossier />
      </section>
    </>
  );
}
