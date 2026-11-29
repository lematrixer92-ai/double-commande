"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { creerClientSupabase } from "@/lib/supabase/public";
import { BUCKET, NOMBRE_MAX_FICHIERS, type StatutPiece } from "@/lib/dossiers";
import { confirmerEnvoi, preparerEnvoi, recommencer } from "./actions";

type Props = {
  jeton: string;
  type: string;
  titre: string;
  aide: string;
  statut: StatutPiece | "manquante";
  nombre: number;
  motif: string | null;
};

const ETIQUETTES: Record<Props["statut"], { texte: string; classe: string }> = {
  manquante: { texte: "À envoyer", classe: "etiquette-piece-manquante" },
  envoyee: { texte: "Envoyée, en attente", classe: "etiquette-piece-envoyee" },
  validee: { texte: "Validée", classe: "etiquette-piece-validee" },
  refusee: { texte: "À refaire", classe: "etiquette-piece-refusee" },
};

/*
  Réduit une photo avant l'envoi (une photo d'iPhone fait souvent 3 à 5 Mo) :
  plus rapide à envoyer, et encore très lisible (2000 pixels de large).
*/
async function reduire(fichier: File): Promise<Blob> {
  if (!fichier.type.startsWith("image/")) return fichier;
  try {
    const image = await createImageBitmap(fichier);
    const echelle = Math.min(1, 2000 / Math.max(image.width, image.height));
    const toile = document.createElement("canvas");
    toile.width = Math.round(image.width * echelle);
    toile.height = Math.round(image.height * echelle);
    toile.getContext("2d")?.drawImage(image, 0, 0, toile.width, toile.height);
    const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/jpeg", 0.85));
    return blob ?? fichier;
  } catch {
    return fichier; // format que le téléphone ne sait pas lire : on envoie tel quel
  }
}

export default function EnvoiPiece({ jeton, type, titre, aide, statut, nombre, motif }: Props) {
  const router = useRouter();
  const choix = useRef<HTMLInputElement>(null);
  const [enCours, setEnCours] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const peutAjouter =
    statut !== "validee" && (statut === "refusee" || nombre < NOMBRE_MAX_FICHIERS);

  async function envoyer(fichier: File) {
    setErreur(null);
    setEnCours("Envoi en cours...");
    try {
      const contenu = await reduire(fichier);
      const typeFichier = contenu.type || fichier.type;
      if (contenu.size > 10 * 1024 * 1024) {
        setErreur("Impossible : ce fichier est trop lourd (10 Mo maximum).");
        return;
      }
      const prep = await preparerEnvoi(jeton, type, typeFichier);
      if (prep.erreur || !prep.chemin || !prep.autorisation) {
        setErreur(prep.erreur ?? "Impossible : réessaie dans un instant.");
        return;
      }
      const { error } = await creerClientSupabase()
        .storage.from(BUCKET)
        .uploadToSignedUrl(prep.chemin, prep.autorisation, contenu, { contentType: typeFichier });
      if (error) {
        setErreur("Impossible : l'envoi a échoué. Vérifie ta connexion internet et réessaie.");
        return;
      }
      const fin = await confirmerEnvoi(jeton, type, prep.chemin);
      if (fin.erreur) {
        setErreur(fin.erreur);
        return;
      }
      router.refresh();
    } catch {
      setErreur("Impossible : pas de connexion internet. Réessaie dans un instant.");
    } finally {
      setEnCours(null);
      if (choix.current) choix.current.value = "";
    }
  }

  async function toutEffacer() {
    setErreur(null);
    setEnCours("Effacement...");
    const r = await recommencer(jeton, type);
    setEnCours(null);
    if (r.erreur) setErreur(r.erreur);
    else router.refresh();
  }

  const etiquette = ETIQUETTES[statut];
  const texteBouton =
    statut === "manquante" || statut === "refusee"
      ? "Prendre en photo"
      : "Ajouter le verso ou une page";

  return (
    <li className="piece">
      <div className="piece-haut">
        <h3>{titre}</h3>
        <span className={`etiquette ${etiquette.classe}`}>{etiquette.texte}</span>
      </div>
      <p className="aide">{aide}</p>
      {statut === "refusee" && motif && (
        <p className="message message-erreur">Refusée par l&apos;auto-école : {motif}</p>
      )}
      {nombre > 0 && statut !== "refusee" && (
        <p className="ligne-detail">
          {nombre} fichier{nombre > 1 ? "s" : ""} envoyé{nombre > 1 ? "s" : ""}.
        </p>
      )}

      {peutAjouter && (
        <div className="boutons">
          <label className={`bouton ${statut === "envoyee" ? "bouton-secondaire" : ""}`} aria-disabled={Boolean(enCours)}>
            {enCours ?? texteBouton}
            <input
              ref={choix}
              type="file"
              accept="image/*,application/pdf"
              className="sr-only"
              disabled={Boolean(enCours)}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void envoyer(f);
              }}
            />
          </label>
          {statut === "envoyee" && (
            <button
              type="button"
              className="bouton bouton-petit bouton-secondaire"
              onClick={toutEffacer}
              disabled={Boolean(enCours)}
            >
              Recommencer
            </button>
          )}
        </div>
      )}
      {erreur && (
        <p className="message message-erreur" role="alert">
          {erreur}
        </p>
      )}
    </li>
  );
}
