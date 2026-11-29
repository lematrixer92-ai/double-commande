import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageLarge from "@/components/PageLarge";
import {
  NATIONALITES,
  ageLe,
  aujourdhuiParis,
  avancement,
  dateEffacement,
  dateLongue,
  piecesDemandees,
  titrePiece,
} from "@/lib/dossiers";
import { liensTemporaires } from "@/lib/dossiers-serveur";
import { chargerDossiers } from "@/lib/dossiers-secretariat";
import { exigerSecretariat } from "@/lib/session";
import { cleSecreteReglee } from "@/lib/supabase/admin";
import FormulaireDossier from "../FormulaireDossier";
import ActionsDossier from "./ActionsDossier";
import VerificationPiece from "./VerificationPiece";

export const metadata: Metadata = { title: "Dossier d'élève · Double Commande" };

export default async function PageDossier({ params }: { params: Promise<{ id: string }> }) {
  await exigerSecretariat();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  // La base ne renvoie le dossier que s'il est de MON auto-école.
  const [trouve] = await chargerDossiers(id);
  if (!trouve) notFound();
  const { dossier, pieces } = trouve;

  const demandees = piecesDemandees(dossier);
  const etat = avancement(dossier, pieces);
  const parType = new Map(pieces.map((p) => [p.type, p]));
  // Pièces envoyées mais plus demandées (la situation de l'élève a changé).
  const enTrop = pieces.filter((p) => !demandees.some((t) => t.type === p.type));
  // Liens de 10 minutes vers les photos (créés seulement après la vérification ci-dessus).
  const liens = cleSecreteReglee ? await liensTemporaires(pieces.flatMap((p) => p.chemins)) : new Map();
  const fichiers = (chemins: string[]) =>
    chemins.map((c) => ({ chemin: c, lien: liens.get(c) ?? null, pdf: c.endsWith(".pdf") }));

  const lienExpire = new Date(dossier.lien_expire_le).getTime() < Date.now();
  const nationalite = NATIONALITES.find((n) => n.valeur === dossier.nationalite)?.texte;

  return (
    <>
      <PageLarge taille="moyenne" />
      <div className="titre-page">
        <h1>
          {dossier.prenom} {dossier.nom}
        </h1>
        <Link href="/dossiers" className="lien-bouton">
          Retour
        </Link>
      </div>

      <section className="carte">
        <p>
          {ageLe(dossier.date_naissance, aujourdhuiParis())} ans (date de naissance :{" "}
          {dateLongue(`${dossier.date_naissance}T12:00:00Z`)}) · Nationalité : {nationalite?.toLowerCase()}
          {dossier.heberge ? " · Hébergé" : ""}
          {dossier.avis_medical ? " · Avis médical" : ""}
        </p>
        {etat.complet ? (
          <p className="message message-succes">
            Dossier complet. Il sera effacé automatiquement le{" "}
            {dateLongue(dateEffacement(dossier))} : pense à faire l&apos;inscription ANTS
            avant.
          </p>
        ) : (
          <p className="ligne-detail">
            {etat.validees} pièce{etat.validees > 1 ? "s" : ""} validée{etat.validees > 1 ? "s" : ""} sur{" "}
            {etat.demandees}.{" "}
            {lienExpire
              ? "Le lien de l'élève a expiré : envoie-lui un nouveau lien."
              : `Lien de l'élève valable jusqu'au ${dateLongue(dossier.lien_expire_le)}.`}
          </p>
        )}
        <ActionsDossier id={dossier.id} prenom={dossier.prenom} />
      </section>

      <p className="aide">
        C&apos;est toi qui vérifies chaque pièce : bon document, lisible, au bon nom,
        pas périmé. Touche une photo pour l&apos;agrandir.
      </p>

      <ul className="pieces">
        {demandees.map((t) => {
          const p = parType.get(t.type);
          return (
            <VerificationPiece
              key={t.type}
              titre={t.titre}
              aide={t.aide}
              pieceId={p?.id ?? null}
              statut={p && p.chemins.length ? p.statut : "manquante"}
              motif={p?.motif ?? null}
              envoyeLe={p?.envoye_le ?? null}
              fichiers={fichiers(p?.chemins ?? [])}
            />
          );
        })}
        {enTrop.map((p) => (
          <VerificationPiece
            key={p.type}
            titre={`${titrePiece(p.type)} (plus demandée)`}
            aide=""
            pieceId={p.id}
            statut={p.statut}
            motif={p.motif}
            envoyeLe={p.envoye_le}
            fichiers={fichiers(p.chemins)}
          />
        ))}
      </ul>

      <details className="carte replie">
        <summary>Modifier la situation de l&apos;élève</summary>
        <FormulaireDossier dossier={dossier} />
      </details>
    </>
  );
}
