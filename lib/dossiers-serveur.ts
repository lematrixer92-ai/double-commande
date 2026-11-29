import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import {
  BUCKET,
  COLONNES_DOSSIER,
  DUREE_LIEN_JOURS,
  JOURS_APRES_COMPLET,
  JOURS_SANS_ACTIVITE,
  avancement,
  type Dossier,
  type Piece,
} from "./dossiers";
import { creerClientAdmin } from "./supabase/admin";

export { BUCKET };

/*
  Ce qui touche aux dossiers des élèves et ne tourne QUE sur le serveur.

  Le lien de l'élève contient un « jeton » au hasard. La base ne garde
  que son empreinte (hash) : même quelqu'un qui lirait la base ne pourrait
  pas reconstruire le lien.
*/

export function empreinte(jeton: string): string {
  return createHash("sha256").update(jeton).digest("hex");
}

export function nouveauJeton() {
  const jeton = randomBytes(24).toString("base64url");
  const expire = new Date(Date.now() + DUREE_LIEN_JOURS * 24 * 60 * 60 * 1000);
  return { jeton, hash: empreinte(jeton), expire: expire.toISOString() };
}

export async function lienEleve(jeton: string): Promise<string> {
  const entetes = await headers();
  const hote = entetes.get("x-forwarded-host") ?? entetes.get("host");
  const protocole = entetes.get("x-forwarded-proto") ?? "https";
  return `${protocole}://${hote}/dossier/${jeton}`;
}

export type DossierEleve = Dossier & { auto_ecole_nom: string; expire: boolean };

// Le dossier qui correspond à un lien d'élève (ou null si le lien est faux).
export async function dossierParJeton(jeton: string): Promise<DossierEleve | null> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(jeton)) return null;
  const { data } = await creerClientAdmin()
    .from("dossiers")
    .select(`${COLONNES_DOSSIER}, auto_ecoles(nom)`)
    .eq("jeton_hash", empreinte(jeton))
    .maybeSingle();
  if (!data) return null;
  const ecole = (data as unknown as { auto_ecoles: { nom: string } | null }).auto_ecoles;
  const dossier = data as unknown as Dossier;
  return {
    ...dossier,
    auto_ecole_nom: ecole?.nom ?? "",
    expire: new Date(dossier.lien_expire_le).getTime() < Date.now(),
  };
}

export async function piecesDuDossier(dossierId: string): Promise<Piece[]> {
  const { data } = await creerClientAdmin()
    .from("pieces")
    .select("*")
    .eq("dossier_id", dossierId);
  return (data ?? []) as Piece[];
}

// Après chaque changement : note l'activité, et la date où le dossier est devenu complet.
export async function noterChangement(dossierId: string) {
  const admin = creerClientAdmin();
  const { data } = await admin
    .from("dossiers")
    .select(COLONNES_DOSSIER)
    .eq("id", dossierId)
    .maybeSingle();
  if (!data) return;
  const dossier = data as unknown as Dossier;
  const { complet } = avancement(dossier, await piecesDuDossier(dossierId));
  await admin
    .from("dossiers")
    .update({
      maj_le: new Date().toISOString(),
      complet_le: complet ? (dossier.complet_le ?? new Date().toISOString()) : null,
    })
    .eq("id", dossierId);
}

// Efface les fichiers puis le dossier (et ses pièces, effacées avec lui).
export async function effacerDossier(dossierId: string) {
  const admin = creerClientAdmin();
  const pieces = await piecesDuDossier(dossierId);
  const chemins = pieces.flatMap((p) => p.chemins);
  if (chemins.length) {
    const { error } = await admin.storage.from(BUCKET).remove(chemins);
    if (error) throw new Error(`Fichiers non effacés : ${error.message}`);
  }
  const { error } = await admin.from("dossiers").delete().eq("id", dossierId);
  if (error) throw new Error(`Dossier non effacé : ${error.message}`);
}

// Effacement automatique (RGPD), lancé chaque matin par /api/rappels.
export async function effacerVieuxDossiers(): Promise<number> {
  const admin = creerClientAdmin();
  const jour = 24 * 60 * 60 * 1000;
  const limiteComplet = new Date(Date.now() - JOURS_APRES_COMPLET * jour).toISOString();
  const limiteActivite = new Date(Date.now() - JOURS_SANS_ACTIVITE * jour).toISOString();
  const { data } = await admin
    .from("dossiers")
    .select("id")
    .or(`complet_le.lt.${limiteComplet},maj_le.lt.${limiteActivite}`);
  let nombre = 0;
  for (const { id } of data ?? []) {
    try {
      await effacerDossier(id);
      nombre += 1;
    } catch (erreur) {
      console.error(erreur);
    }
  }
  return nombre;
}

// Des liens temporaires (10 minutes) pour que le secrétariat voie les photos.
export async function liensTemporaires(chemins: string[]): Promise<Map<string, string>> {
  const liens = new Map<string, string>();
  if (chemins.length === 0) return liens;
  const { data } = await creerClientAdmin()
    .storage.from(BUCKET)
    .createSignedUrls(chemins, 600);
  for (const l of data ?? []) if (l.path && l.signedUrl) liens.set(l.path, l.signedUrl);
  return liens;
}
