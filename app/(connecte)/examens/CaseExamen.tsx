"use client";

import { useActionState } from "react";
import MessageFormulaire from "@/components/MessageFormulaire";
import { cocherExamen } from "./actions";

// Un bouton-case du planning : « Heures payées » ou « Saisies sur ENPC ».
// Un appui coche, un nouvel appui décoche.
export default function CaseExamen({
  id,
  nom,
  coche,
  texte,
}: {
  id: string;
  nom: "heures_payees" | "heures_saisies";
  coche: boolean;
  texte: string;
}) {
  const [etat, action, enCours] = useActionState(cocherExamen, {});
  return (
    <form action={action} className="case-examen">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="case" value={nom} />
      <input type="hidden" name="valeur" value={String(!coche)} />
      <button
        type="submit"
        className={`bouton bouton-petit case-bouton ${coche ? "case-cochee" : ""}`}
        aria-pressed={coche}
        disabled={enCours}
      >
        <span className="case-marque" aria-hidden="true">
          {coche ? "✓" : ""}
        </span>
        {texte}
      </button>
      <MessageFormulaire etat={etat} />
    </form>
  );
}
