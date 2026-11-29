"use client";

import { useActionState, useState } from "react";
import MessageFormulaire from "@/components/MessageFormulaire";
import PartageLien from "@/components/PartageLien";
import { nouveauLienDossier, supprimerDossier } from "../actions";
import { AIDE_LIEN_ELEVE, texteLienEleve } from "../FormulaireDossier";

// « Nouveau lien » pour l'élève, et « Effacer le dossier ».
export default function ActionsDossier({ id, prenom }: { id: string; prenom: string }) {
  const [etatLien, actionLien, lienEnCours] = useActionState(nouveauLienDossier, {});
  const [etatSuppr, actionSuppr, supprEnCours] = useActionState(supprimerDossier, {});
  const [confirmer, setConfirmer] = useState(false);

  return (
    <div className="formulaire">
      {!confirmer ? (
        <div className="boutons">
          <form action={actionLien}>
            <input type="hidden" name="id" value={id} />
            <button className="bouton bouton-petit bouton-secondaire" type="submit" disabled={lienEnCours}>
              Nouveau lien pour l&apos;élève
            </button>
          </form>
          <button
            className="bouton bouton-petit bouton-danger-leger"
            type="button"
            onClick={() => setConfirmer(true)}
          >
            Effacer le dossier
          </button>
        </div>
      ) : (
        <form action={actionSuppr} className="confirmation">
          <p>
            Effacer le dossier de {prenom} ? Toutes ses photos sont supprimées
            pour de bon, et son lien ne marche plus.
          </p>
          <input type="hidden" name="id" value={id} />
          <div className="boutons">
            <button className="bouton bouton-petit bouton-danger" type="submit" disabled={supprEnCours}>
              {supprEnCours ? "Effacement..." : "Oui, tout effacer"}
            </button>
            <button
              className="bouton bouton-petit bouton-secondaire"
              type="button"
              onClick={() => setConfirmer(false)}
            >
              Annuler
            </button>
          </div>
        </form>
      )}
      <MessageFormulaire etat={etatSuppr} />
      <MessageFormulaire etat={etatLien} />
      {etatLien.lien && (
        <PartageLien lien={etatLien.lien} texte={texteLienEleve(prenom)} aide={AIDE_LIEN_ELEVE} sujet="Ton dossier pour le permis" />
      )}
    </div>
  );
}
