"use server";

import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { NOMBRE_MAX_FICHIERS, piecesDemandees, titrePiece } from "@/lib/dossiers";
import {
  BUCKET,
  dossierParJeton,
  noterChangement,
  piecesDuDossier,
} from "@/lib/dossiers-serveur";
import { notifier, secretariatDe } from "@/lib/notifications";
import { cleSecreteReglee, creerClientAdmin } from "@/lib/supabase/admin";

/*
  Les actions de l'élève (sans compte : il est reconnu par son lien).
  Chaque action vérifie d'abord le lien, puis que la pièce fait bien
  partie de SON dossier. Le serveur choisit seul où ranger le fichier.

  La photo ne passe pas par Vercel : le serveur donne une autorisation
  d'envoi valable pour UN fichier, et le téléphone l'envoie directement
  dans l'espace privé de Supabase.
*/

const TYPES_ACCEPTES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "application/pdf": "pdf",
};

type Resultat = { erreur?: string };

async function verifier(jeton: string, type: string) {
  if (!cleSecreteReglee) return { erreur: "Impossible : l'envoi n'est pas encore activé. Préviens ton auto-école." };
  const dossier = await dossierParJeton(jeton);
  if (!dossier || dossier.expire) {
    return { erreur: "Impossible : ce lien ne marche plus. Demande un nouveau lien à ton auto-école." };
  }
  if (!piecesDemandees(dossier).some((p) => p.type === type)) {
    return { erreur: "Impossible : cette pièce n'est pas demandée dans ton dossier." };
  }
  const piece = (await piecesDuDossier(dossier.id)).find((p) => p.type === type) ?? null;
  if (piece?.statut === "validee") {
    return { erreur: "Impossible : cette pièce est déjà validée par l'auto-école." };
  }
  return { dossier, piece };
}

export async function preparerEnvoi(
  jeton: string,
  type: string,
  typeFichier: string,
): Promise<Resultat & { chemin?: string; autorisation?: string }> {
  const v = await verifier(jeton, type);
  if ("erreur" in v) return { erreur: v.erreur };
  const extension = TYPES_ACCEPTES[typeFichier];
  if (!extension) return { erreur: "Impossible : envoie une photo ou un PDF." };
  const dejaEnvoyes = v.piece?.statut === "refusee" ? 0 : (v.piece?.chemins.length ?? 0);
  if (dejaEnvoyes >= NOMBRE_MAX_FICHIERS) {
    return { erreur: `Impossible : ${NOMBRE_MAX_FICHIERS} fichiers maximum par pièce. Appuie sur « Recommencer » pour tout renvoyer.` };
  }

  const chemin = `${v.dossier.auto_ecole_id}/${v.dossier.id}/${type}-${randomUUID()}.${extension}`;
  const { data, error } = await creerClientAdmin().storage.from(BUCKET).createSignedUploadUrl(chemin);
  if (error || !data) return { erreur: "Impossible : l'envoi n'a pas pu commencer. Réessaie dans un instant." };
  return { chemin, autorisation: data.token };
}

export async function confirmerEnvoi(jeton: string, type: string, chemin: string): Promise<Resultat> {
  const v = await verifier(jeton, type);
  if ("erreur" in v) return { erreur: v.erreur };
  const { dossier, piece } = v;
  if (!chemin.startsWith(`${dossier.auto_ecole_id}/${dossier.id}/${type}-`)) {
    return { erreur: "Impossible : ce fichier ne correspond pas à ton dossier." };
  }
  const admin = creerClientAdmin();
  const { data: existe } = await admin.storage.from(BUCKET).exists(chemin);
  if (!existe) return { erreur: "Impossible : le fichier n'est pas arrivé. Réessaie." };

  // Une pièce refusée : on efface l'ancien envoi et on repart de zéro.
  const anciens = piece?.statut === "refusee" ? piece.chemins : [];
  const chemins = piece?.statut === "refusee" ? [chemin] : [...(piece?.chemins ?? []), chemin];
  const ligne = {
    chemins,
    statut: "envoyee",
    motif: null,
    verifie_le: null,
    envoye_le: new Date().toISOString(),
  };
  const { error } = piece
    ? await admin.from("pieces").update(ligne).eq("id", piece.id)
    : await admin.from("pieces").insert({ ...ligne, dossier_id: dossier.id, type });
  if (error) return { erreur: "Impossible : la pièce n'a pas pu être enregistrée. Réessaie." };
  if (anciens.length) await admin.storage.from(BUCKET).remove(anciens);
  await noterChangement(dossier.id);

  after(async () => {
    await notifier(await secretariatDe(dossier.auto_ecole_id), {
      titre: `Dossier de ${dossier.prenom} ${dossier.nom}`.trim(),
      texte: `Nouvelle pièce à vérifier : ${titrePiece(type)}.`,
      url: `/dossiers/${dossier.id}`,
      tag: `dossier-${dossier.id}`,
    });
  });
  return {};
}

export async function recommencer(jeton: string, type: string): Promise<Resultat> {
  const v = await verifier(jeton, type);
  if ("erreur" in v) return { erreur: v.erreur };
  if (!v.piece) return {};
  const admin = creerClientAdmin();
  if (v.piece.chemins.length) await admin.storage.from(BUCKET).remove(v.piece.chemins);
  await admin.from("pieces").delete().eq("id", v.piece.id);
  await noterChangement(v.dossier.id);
  return {};
}
