import type { Metadata } from "next";
import Link from "next/link";
import PageLarge from "@/components/PageLarge";
import Plaque from "@/components/Plaque";
import { compterAFaire } from "@/lib/a-faire";
import { chargerNonLus } from "@/lib/conversations";
import { avancement } from "@/lib/dossiers";
import { chargerDossiers } from "@/lib/dossiers-secretariat";
import { compterExamensEnAlerte } from "@/lib/examens-serveur";
import { chargerFlotte, depuisQuand } from "@/lib/flotte";
import { exigerPersonne } from "@/lib/session";

export const metadata: Metadata = { title: "Accueil · Double Commande" };

export default async function PageAccueil() {
  const moi = await exigerPersonne();
  const secretariat = moi.role === "secretariat";
  const [{ voitures, cartes }, aFaireVoitures, nonLusParConversation, dossiers, examensEnAlerte] =
    await Promise.all([
      chargerFlotte(),
      secretariat ? compterAFaire() : 0,
      chargerNonLus(),
      secretariat ? chargerDossiers() : [],
      secretariat ? compterExamensEnAlerte() : 0,
    ]);
  const aFaire = aFaireVoitures + examensEnAlerte;
  const dossiersAVerifier = dossiers.filter(
    (x) => avancement(x.dossier, x.pieces).aVerifier > 0,
  ).length;
  const nonLus = [...nonLusParConversation.values()].reduce((a, b) => a + b, 0);
  const maVoiture = voitures.find((v) => v.pris_par === moi.id);
  const maCarte = cartes.find((c) => c.pris_par === moi.id);
  const libres = voitures.filter((v) => !v.pris_par && !v.indisponible).length;

  return (
    <>
      <div className="titre-page">
        <h1>Bonjour {moi.prenom} !</h1>
        <p className={`badge ${secretariat ? "badge-secretariat" : ""}`}>
          {secretariat ? "Secrétariat" : "Moniteur"}
        </p>
      </div>

      {secretariat && <PageLarge />}

      <div className="tuiles">
        {secretariat && (
          <Link href="/a-faire" className={`carte carte-lien ${aFaire > 0 ? "carte-alerte" : ""}`}>
            <h2>À faire</h2>
            <p>
              {aFaire === 0
                ? "Rien à faire : tout est en ordre."
                : `${aFaire} chose${aFaire > 1 ? "s" : ""} à faire : voitures à vérifier, dates proches, plein, lavage, examens.`}
            </p>
          </Link>
        )}

        <Link href="/voitures" className="carte carte-lien">
          <h2>{cartes.length > 0 ? "Les voitures et les cartes" : "Les voitures"}</h2>
          {!secretariat && maVoiture ? (
            <div className="accueil-ma-voiture">
              <p>
                Tu as la {maVoiture.modele} {depuisQuand(maVoiture.pris_depuis)}.
              </p>
              <Plaque numero={maVoiture.immatriculation} />
            </div>
          ) : (
            <p>
              {libres} voiture{libres > 1 ? "s" : ""} libre{libres > 1 ? "s" : ""} sur{" "}
              {voitures.length}.
            </p>
          )}
          {!secretariat && maCarte && <p>Tu as la {maCarte.nom.toLowerCase()}.</p>}
        </Link>

        <Link href="/messages" className={`carte carte-lien ${nonLus > 0 ? "carte-alerte" : ""}`}>
          <h2>Messages</h2>
          <p>
            {nonLus > 0
              ? `${nonLus} nouveau${nonLus > 1 ? "x" : ""} message${nonLus > 1 ? "s" : ""}.`
              : secretariat
                ? "Le mini chat avec les moniteurs."
                : "Le mini chat avec le secrétariat."}
          </p>
        </Link>

        <Link href="/notifications" className="carte carte-lien">
          <h2>Installer et notifications</h2>
          <p>Mettre l&apos;appli sur ton écran d&apos;accueil et recevoir les alertes.</p>
        </Link>

        {secretariat && (
          <Link
            href="/examens"
            className={`carte carte-lien ${examensEnAlerte > 0 ? "carte-alerte" : ""}`}
          >
            <h2>Examens de conduite</h2>
            <p>
              {examensEnAlerte > 0
                ? `${examensEnAlerte} examen${examensEnAlerte > 1 ? "s" : ""} bientôt : heures pas payées ou pas saisies sur ENPC.`
                : "Le planning des examens : date, lieu, élève, moniteur."}
            </p>
          </Link>
        )}

        {secretariat && (
          <Link
            href="/dossiers"
            className={`carte carte-lien ${dossiersAVerifier > 0 ? "carte-alerte" : ""}`}
          >
            <h2>Dossiers des élèves</h2>
            <p>
              {dossiersAVerifier > 0
                ? `${dossiersAVerifier} dossier${dossiersAVerifier > 1 ? "s" : ""} avec des pièces à vérifier.`
                : "Envoyer un lien à un élève pour qu'il photographie ses documents."}
            </p>
          </Link>
        )}

        {secretariat && (
          <Link href="/moniteurs" className="carte carte-lien">
            <h2>Les moniteurs</h2>
            <p>Inviter un moniteur, lui envoyer un nouveau lien, supprimer son compte.</p>
          </Link>
        )}

        {secretariat && (
          <Link href="/historique" className="carte carte-lien">
            <h2>Historique</h2>
            <p>Entretiens, problèmes, indisponibilités, lavages, pleins.</p>
          </Link>
        )}
      </div>

      <Link href="/mot-de-passe" className="bouton bouton-secondaire">
        Changer mon mot de passe
      </Link>

      <Link href="/confidentialite" className="lien-bouton">
        Tes données et tes droits (RGPD)
      </Link>

      <p className="pied">Étape 7 sur 9 : l&apos;appli installée et les notifications.</p>
    </>
  );
}
