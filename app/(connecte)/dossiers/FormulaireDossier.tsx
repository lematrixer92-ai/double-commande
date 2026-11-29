"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import MessageFormulaire from "@/components/MessageFormulaire";
import PartageLien from "@/components/PartageLien";
import { DUREE_LIEN_JOURS, NATIONALITES, type Dossier } from "@/lib/dossiers";
import { creerDossier, modifierDossier, type EtatDossier } from "./actions";

type Champs = {
  prenom: string;
  nom: string;
  date_naissance: string;
  nationalite: string;
  heberge: boolean;
  avis_medical: boolean;
};

const VIDE: Champs = {
  prenom: "",
  nom: "",
  date_naissance: "",
  nationalite: "francaise",
  heberge: false,
  avis_medical: false,
};

export function texteLienEleve(prenom?: string) {
  return `Bonjour${prenom ? ` ${prenom}` : ""}, voici ton lien pour envoyer les pièces de ton dossier de permis à l'auto-école (photos ou PDF) :`;
}
export const AIDE_LIEN_ELEVE = `Le lien marche pendant ${DUREE_LIEN_JOURS} jours, autant de fois que l'élève veut. S'il ne marche plus, appuie sur « Nouveau lien ».`;

// Le formulaire pour créer un dossier, ou modifier la situation de l'élève.
export default function FormulaireDossier({ dossier }: { dossier?: Dossier }) {
  const depart: Champs = dossier
    ? {
        prenom: dossier.prenom,
        nom: dossier.nom,
        date_naissance: dossier.date_naissance,
        nationalite: dossier.nationalite,
        heberge: dossier.heberge,
        avis_medical: dossier.avis_medical,
      }
    : VIDE;
  const [champs, setChamps] = useState<Champs>(depart);
  const departTexte = JSON.stringify(depart);
  // Si la fiche change ailleurs, on reprend les nouvelles valeurs.
  useEffect(() => setChamps(JSON.parse(departTexte)), [departTexte]);

  const [etat, action, enCours] = useActionState(
    async (precedent: EtatDossier, f: FormData) => {
      const r = dossier ? await modifierDossier(precedent, f) : await creerDossier(precedent, f);
      if (!dossier && r.lien) setChamps(VIDE);
      return r;
    },
    {},
  );

  const texte = (nom: "prenom" | "nom" | "date_naissance") => ({
    name: nom,
    value: champs[nom],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setChamps({ ...champs, [nom]: e.target.value }),
  });
  const coche = (nom: "heberge" | "avis_medical") => ({
    name: nom,
    checked: champs[nom],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setChamps({ ...champs, [nom]: e.target.checked }),
  });

  return (
    <form action={action} className="formulaire">
      {dossier && <input type="hidden" name="id" value={dossier.id} />}
      <label className="champ">
        Prénom de l&apos;élève
        <input {...texte("prenom")} autoComplete="off" required />
      </label>
      <label className="champ">
        Nom
        <input {...texte("nom")} autoComplete="off" />
      </label>
      <label className="champ">
        Date de naissance
        <input {...texte("date_naissance")} type="date" required />
      </label>
      <fieldset className="champ choix">
        <legend>Nationalité</legend>
        {NATIONALITES.map((n) => (
          <label key={n.valeur}>
            <input
              type="radio"
              name="nationalite"
              value={n.valeur}
              checked={champs.nationalite === n.valeur}
              onChange={() => setChamps({ ...champs, nationalite: n.valeur })}
            />
            {n.texte}
          </label>
        ))}
      </fieldset>
      <fieldset className="champ choix">
        <legend>Situation</legend>
        <label>
          <input type="checkbox" {...coche("heberge")} />
          Hébergé chez quelqu&apos;un (parents, proche)
        </label>
        <label>
          <input type="checkbox" {...coche("avis_medical")} />
          Avis médical nécessaire
        </label>
      </fieldset>
      <p className="aide">
        L&apos;appli en déduit les pièces à demander : ASSR avant 21 ans, JDC de 17 à
        25 ans, pièce d&apos;un parent si l&apos;élève est mineur, titre de séjour hors
        Union européenne.
      </p>

      <button className="bouton" type="submit" disabled={enCours}>
        {enCours ? "Enregistrement..." : dossier ? "Enregistrer" : "Créer le dossier"}
      </button>

      <MessageFormulaire etat={etat} />
      {etat.lien && (
        <>
          <PartageLien lien={etat.lien} texte={texteLienEleve(etat.prenom)} aide={AIDE_LIEN_ELEVE} sujet="Ton dossier pour le permis" />
          {etat.id && (
            <Link href={`/dossiers/${etat.id}`} className="lien-bouton">
              Voir le dossier
            </Link>
          )}
        </>
      )}
    </form>
  );
}
