import type { Metadata } from "next";
import Link from "next/link";
import EnDirect from "@/components/EnDirect";
import PageLarge from "@/components/PageLarge";
import Plaque from "@/components/Plaque";
import { chargerAFaire, GROUPES, type Groupe } from "@/lib/a-faire";
import { dansCombien, enAlerte, heureCourte, manques } from "@/lib/examens";
import { chargerExamens } from "@/lib/examens-serveur";
import { aujourdhui } from "@/lib/flotte";
import { exigerSecretariat } from "@/lib/session";

export const metadata: Metadata = { title: "À faire · Double Commande" };

export default async function PageAFaire() {
  await exigerSecretariat();
  const [groupes, examens] = await Promise.all([chargerAFaire(), chargerExamens()]);
  const ceJour = aujourdhui();
  const examensEnAlerte = examens.filter((e) => enAlerte(e, ceJour));
  const total =
    Object.values(groupes).reduce((n, taches) => n + taches.length, 0) + examensEnAlerte.length;

  return (
    <>
      <EnDirect tables={["voitures"]} />
      <PageLarge />

      <div className="titre-page">
        <h1>À faire</h1>
        <Link href="/accueil" className="lien-bouton">
          Retour
        </Link>
      </div>

      {total === 0 ? (
        <section className="carte">
          <h2>Rien à faire, tout est en ordre</h2>
          <p>Aucune voiture à vérifier, aucune date proche, plein et lavage à jour.</p>
        </section>
      ) : (
        <div className="colonnes">
          {examensEnAlerte.length > 0 && (
            <section className="carte a-faire-groupe a-faire-urgent">
              <h2>Examens bientôt ({examensEnAlerte.length})</h2>
              <p className="aide">Examens dans 7 jours ou moins : il manque le paiement ou ENPC.</p>
              <ul className="lignes">
                {examensEnAlerte.map((e) => (
                  <li key={e.id}>
                    <Link href="/examens" className="ligne tache">
                      <span className="etiquette etiquette-tache-examen">Examen</span>
                      <span className="ligne-nom">
                        {e.eleve} : {dansCombien(e.date_examen, ceJour)}
                        {e.heure ? ` à ${heureCourte(e.heure)}` : ""}
                      </span>
                      <span className="ligne-detail">
                        {e.lieu}. Il manque : {manques(e).join(" et ")}.
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {(Object.keys(GROUPES) as Groupe[]).map(
            (groupe) =>
              groupes[groupe].length > 0 && (
                <section key={groupe} className={`carte a-faire-groupe a-faire-${groupe}`}>
                  <h2>
                    {GROUPES[groupe].titre} ({groupes[groupe].length})
                  </h2>
                  <p className="aide">{GROUPES[groupe].aide}</p>
                  <ul className="lignes">
                    {groupes[groupe].map((t) => (
                      <li key={t.cle}>
                        <Link href={`/voitures/${t.voitureId}`} className="ligne tache">
                          <span className={`etiquette etiquette-tache-${t.type}`}>{t.titre}</span>
                          <span className="tache-voiture">
                            <span className="ligne-nom">{t.modele}</span>
                            <Plaque numero={t.immatriculation} />
                          </span>
                          <span className="ligne-detail">{t.detail}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ),
          )}
        </div>
      )}

      <p className="aide">
        Les dates apparaissent ici 30 jours avant l&apos;échéance, et le lavage 11 jours après le
        dernier. Touche une ligne pour ouvrir la fiche de la voiture.
      </p>
    </>
  );
}
