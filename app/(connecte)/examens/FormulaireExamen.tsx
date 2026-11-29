"use client";

import { useActionState, useState } from "react";
import MessageFormulaire from "@/components/MessageFormulaire";
import { NOM_LOGICIEL, type Examen, type Moniteur } from "@/lib/examens";
import { enregistrerExamen, supprimerExamen } from "./actions";

// La fiche d'un examen : vide pour un nouvel examen, pré-remplie pour le modifier.
export default function FormulaireExamen({
  examen,
  moniteurs,
}: {
  examen?: Examen;
  moniteurs: Moniteur[];
}) {
  const [etat, action, enCours] = useActionState(enregistrerExamen, {});
  const [etatSuppr, actionSuppr, supprEnCours] = useActionState(supprimerExamen, {});
  const [confirmer, setConfirmer] = useState(false);

  return (
    <>
      <form action={action} className="formulaire">
        {examen && <input type="hidden" name="id" value={examen.id} />}
        <label className="champ">
          Élève
          <input
            name="eleve"
            defaultValue={examen?.eleve}
            placeholder="Prénom et nom"
            autoComplete="off"
            required
          />
        </label>
        <div className="champs-cote">
          <label className="champ">
            Date de l&apos;examen
            <input type="date" name="date_examen" defaultValue={examen?.date_examen} required />
          </label>
          <label className="champ">
            Heure
            <input type="time" name="heure" defaultValue={examen?.heure?.slice(0, 5) ?? ""} />
          </label>
        </div>
        <label className="champ">
          Lieu de l&apos;examen
          <input
            name="lieu"
            defaultValue={examen?.lieu}
            placeholder="Ex. : centre d'examen de Rungis"
            required
          />
        </label>
        <label className="champ">
          Moniteur qui accompagne
          <select name="moniteur_id" defaultValue={examen?.moniteur_id ?? ""}>
            <option value="">Pas encore choisi</option>
            {moniteurs.map((m) => (
              <option key={m.id} value={m.id}>
                {m.prenom} {m.nom}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="champ choix choix-colonne">
          <legend>Avant l&apos;examen</legend>
          <label>
            <input type="checkbox" name="heures_payees" defaultChecked={examen?.heures_payees} />
            Les heures de conduite sont payées
          </label>
          <label>
            <input type="checkbox" name="heures_saisies" defaultChecked={examen?.heures_saisies} />
            Les heures sont saisies sur {NOM_LOGICIEL}
          </label>
        </fieldset>
        <label className="champ">
          Note (facultatif)
          <textarea
            name="notes"
            rows={2}
            maxLength={500}
            defaultValue={examen?.notes ?? ""}
            placeholder="Ex. : 2e passage, apporter la convocation"
          />
        </label>
        <p className="aide">
          L&apos;heure, le moniteur et la note sont facultatifs : tu peux les remplir plus tard.
        </p>
        <button className="bouton" type="submit" disabled={enCours}>
          {enCours ? "Enregistrement..." : examen ? "Enregistrer" : "Ajouter cet examen"}
        </button>
        <MessageFormulaire etat={etat} />
      </form>

      {examen &&
        (!confirmer ? (
          <button
            className="bouton bouton-danger-leger"
            type="button"
            onClick={() => setConfirmer(true)}
          >
            Supprimer cet examen
          </button>
        ) : (
          <form action={actionSuppr} className="carte confirmation">
            <p>Supprimer l&apos;examen de {examen.eleve} du planning ?</p>
            <input type="hidden" name="id" value={examen.id} />
            <div className="boutons">
              <button
                className="bouton bouton-petit bouton-danger"
                type="submit"
                disabled={supprEnCours}
              >
                {supprEnCours ? "Suppression..." : "Oui, supprimer"}
              </button>
              <button
                className="bouton bouton-petit bouton-secondaire"
                type="button"
                onClick={() => setConfirmer(false)}
              >
                Annuler
              </button>
            </div>
            <MessageFormulaire etat={etatSuppr} />
          </form>
        ))}
    </>
  );
}
