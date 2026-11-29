import type { Metadata } from "next";
import Link from "next/link";
import PageLarge from "@/components/PageLarge";
import {
  dansCombien,
  enAlerte,
  heureCourte,
  JOURS_ALERTE_EXAMEN,
  JOURS_CONSERVATION_EXAMEN,
  jourLong,
  manques,
  NOM_LOGICIEL,
  parSemaine,
  titreSemaine,
  type Examen,
  type Moniteur,
} from "@/lib/examens";
import { chargerExamens, chargerMoniteurs } from "@/lib/examens-serveur";
import { aujourdhui } from "@/lib/flotte";
import { exigerSecretariat } from "@/lib/session";
import CaseExamen from "./CaseExamen";

export const metadata: Metadata = { title: "Examens · Double Commande" };

const MESSAGES: Record<string, string> = {
  ajoute: "L'examen est ajouté au planning.",
  modifie: "C'est enregistré.",
  supprime: "L'examen est retiré du planning.",
};

function majuscule(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function LigneExamen({
  e,
  moniteurs,
  ceJour,
}: {
  e: Examen;
  moniteurs: Moniteur[];
  ceJour: string;
}) {
  const moniteur = moniteurs.find((m) => m.id === e.moniteur_id);
  const alerte = enAlerte(e, ceJour);
  return (
    <li className={`ligne examen ${alerte ? "examen-alerte" : ""}`}>
      <div className="examen-haut">
        <span className="examen-heure">{heureCourte(e.heure) || "Heure ?"}</span>
        <span className="examen-infos">
          <span className="ligne-nom">{e.eleve}</span>
          <span className="ligne-detail">
            {e.lieu}
            {moniteur ? ` · avec ${moniteur.prenom}` : ""}
          </span>
          {e.notes && <span className="ligne-detail examen-note">{e.notes}</span>}
        </span>
        <Link href={`/examens/${e.id}`} className="lien-bouton">
          Modifier
        </Link>
      </div>
      <div className="boutons">
        <CaseExamen id={e.id} nom="heures_payees" coche={e.heures_payees} texte="Heures payées" />
        <CaseExamen
          id={e.id}
          nom="heures_saisies"
          coche={e.heures_saisies}
          texte={`Saisies sur ${NOM_LOGICIEL}`}
        />
      </div>
      {alerte && (
        <p className="examen-manque" role="alert">
          Attention, examen {dansCombien(e.date_examen, ceJour)} : {manques(e).join(" et ")}.
        </p>
      )}
    </li>
  );
}

export default async function PageExamens({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await exigerSecretariat();
  const parametres = await searchParams;
  const message = Object.keys(MESSAGES).find((cle) => parametres[cle]);
  const [examens, moniteurs] = await Promise.all([chargerExamens(), chargerMoniteurs()]);
  const ceJour = aujourdhui();

  const aVenir = examens.filter((e) => e.date_examen >= ceJour);
  const passes = examens.filter((e) => e.date_examen < ceJour).reverse();
  const alertes = aVenir.filter((e) => enAlerte(e, ceJour)).length;

  return (
    <>
      <PageLarge taille="moyenne" />
      <div className="titre-page">
        <h1>Examens de conduite</h1>
        <Link href="/accueil" className="lien-bouton">
          Retour
        </Link>
      </div>

      {message && (
        <p className="message message-succes" role="status">
          {MESSAGES[message]}
        </p>
      )}

      <Link href="/examens/nouveau" className="bouton">
        Ajouter un examen
      </Link>

      {alertes > 0 && (
        <p className="message message-erreur" role="alert">
          {alertes === 1
            ? "1 examen arrive bientôt et il manque quelque chose (paiement ou ENPC)."
            : `${alertes} examens arrivent bientôt et il manque quelque chose (paiement ou ENPC).`}
        </p>
      )}

      {aVenir.length === 0 ? (
        <section className="carte">
          <h2>Aucun examen prévu</h2>
          <p>Ajoute le prochain examen d&apos;un élève : date, heure, lieu et moniteur.</p>
        </section>
      ) : (
        parSemaine(aVenir).map((s) => (
          <section key={s.lundi} className="carte">
            <h2>{titreSemaine(s.lundi, ceJour)}</h2>
            {s.jours.map((j) => (
              <div key={j.jour} className="examen-jour">
                <h3>
                  {majuscule(jourLong(j.jour))} <span className="aide">({dansCombien(j.jour, ceJour)})</span>
                </h3>
                <ul className="lignes">
                  {j.examens.map((e) => (
                    <LigneExamen key={e.id} e={e} moniteurs={moniteurs} ceJour={ceJour} />
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))
      )}

      {passes.length > 0 && (
        <details className="carte replie">
          <summary>Examens passés ({passes.length})</summary>
          <ul className="lignes">
            {passes.map((e) => (
              <li key={e.id} className="ligne">
                <Link href={`/examens/${e.id}`} className="ligne-lien">
                  <span className="ligne-nom">{e.eleve}</span>
                  <span className="ligne-detail">
                    {jourLong(e.date_examen)} · {e.lieu}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="aide">
        Coche « Heures payées » et « Saisies sur {NOM_LOGICIEL} » pour chaque élève. S&apos;il
        manque l&apos;une des deux {JOURS_ALERTE_EXAMEN} jours avant l&apos;examen, une alerte
        s&apos;affiche ici et dans « À faire ». Les examens passés sont effacés au bout de{" "}
        {JOURS_CONSERVATION_EXAMEN} jours.
      </p>
    </>
  );
}
