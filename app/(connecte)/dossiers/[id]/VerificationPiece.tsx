"use client";

import { useActionState, useState } from "react";
import MessageFormulaire from "@/components/MessageFormulaire";
import type { StatutPiece } from "@/lib/dossiers";
import { refuserPiece, validerPiece } from "../actions";

type Fichier = { chemin: string; lien: string | null; pdf: boolean };

type Props = {
  titre: string;
  aide: string;
  pieceId: number | null;
  statut: StatutPiece | "manquante";
  motif: string | null;
  envoyeLe: string | null;
  fichiers: Fichier[];
};

const ETIQUETTES: Record<Props["statut"], { texte: string; classe: string }> = {
  manquante: { texte: "Pas encore envoyée", classe: "etiquette-piece-manquante" },
  envoyee: { texte: "À vérifier", classe: "etiquette-piece-envoyee" },
  validee: { texte: "Validée", classe: "etiquette-piece-validee" },
  refusee: { texte: "Refusée", classe: "etiquette-piece-refusee" },
};

// Une pièce du dossier : les photos, et « Valider » / « Refuser ».
export default function VerificationPiece(p: Props) {
  const [etatV, actionV, enCoursV] = useActionState(validerPiece, {});
  const [etatR, actionR, enCoursR] = useActionState(refuserPiece, {});
  const [refuser, setRefuser] = useState(false);
  const [motif, setMotif] = useState("");
  const etiquette = ETIQUETTES[p.statut];

  return (
    <li className="piece">
      <div className="piece-haut">
        <h3>{p.titre}</h3>
        <span className={`etiquette ${etiquette.classe}`}>{etiquette.texte}</span>
      </div>
      {p.statut === "manquante" && <p className="aide">{p.aide}</p>}
      {p.statut === "refusee" && p.motif && (
        <p className="ligne-detail">Raison donnée à l&apos;élève : {p.motif}</p>
      )}

      {p.fichiers.length > 0 && (
        <div className="piece-fichiers">
          {p.fichiers.map((f, i) =>
            !f.lien ? (
              <p key={f.chemin} className="ligne-detail">Fichier introuvable.</p>
            ) : f.pdf ? (
              <a key={f.chemin} href={f.lien} target="_blank" rel="noreferrer" className="bouton bouton-petit bouton-secondaire">
                Ouvrir le PDF {p.fichiers.length > 1 ? i + 1 : ""}
              </a>
            ) : (
              <a key={f.chemin} href={f.lien} target="_blank" rel="noreferrer" className="piece-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.lien} alt={`${p.titre}, photo ${i + 1}`} />
              </a>
            ),
          )}
        </div>
      )}

      {p.pieceId !== null && p.statut !== "manquante" && (
        <>
          {!refuser ? (
            <div className="boutons">
              {p.statut !== "validee" && (
                <form action={actionV}>
                  <input type="hidden" name="piece" value={p.pieceId} />
                  <button className="bouton bouton-petit" type="submit" disabled={enCoursV}>
                    {enCoursV ? "..." : "Valider"}
                  </button>
                </form>
              )}
              {p.statut !== "refusee" && (
                <button
                  type="button"
                  className="bouton bouton-petit bouton-danger-leger"
                  onClick={() => setRefuser(true)}
                >
                  Refuser
                </button>
              )}
            </div>
          ) : (
            <form
              action={async (f) => {
                await actionR(f);
                setRefuser(false);
                setMotif("");
              }}
              className="formulaire"
            >
              <input type="hidden" name="piece" value={p.pieceId} />
              <label className="champ">
                Pourquoi ? (l&apos;élève verra ce message)
                <input
                  name="motif"
                  value={motif}
                  onChange={(e) => setMotif(e.target.value)}
                  placeholder="Ex. : photo floue, justificatif de plus de 6 mois"
                  maxLength={300}
                  required
                />
              </label>
              <div className="boutons">
                <button className="bouton bouton-petit bouton-danger" type="submit" disabled={enCoursR}>
                  Refuser la pièce
                </button>
                <button
                  className="bouton bouton-petit bouton-secondaire"
                  type="button"
                  onClick={() => setRefuser(false)}
                >
                  Annuler
                </button>
              </div>
            </form>
          )}
          <MessageFormulaire etat={etatV} />
          <MessageFormulaire etat={etatR} />
        </>
      )}
    </li>
  );
}
