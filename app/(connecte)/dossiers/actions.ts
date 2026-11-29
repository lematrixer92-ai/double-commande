"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ageLe, aujourdhuiParis, type Nationalite } from "@/lib/dossiers";
import {
  effacerDossier,
  lienEleve,
  noterChangement,
  nouveauJeton,
} from "@/lib/dossiers-serveur";
import type { EtatFormulaire } from "@/lib/erreurs";
import { maPersonne } from "@/lib/session";
import { cleSecreteReglee, creerClientAdmin } from "@/lib/supabase/admin";
import { creerClientServeur } from "@/lib/supabase/serveur";

/*
  Les actions du secrétariat sur les dossiers des élèves.
  Chacune vérifie d'abord que la personne connectée fait partie du
  secrétariat, et que le dossier est bien celui de SON auto-école (la
  sécurité de la base cache les autres). Ensuite seulement, le serveur
  écrit avec le client administrateur.
*/

export type EtatDossier = EtatFormulaire & { id?: string };

const REFUS = "Impossible : seul le secrétariat peut gérer les dossiers des élèves.";
const CLE_MANQUANTE =
  "Impossible : la clé secrète Supabase n'est pas encore réglée dans Vercel (SUPABASE_SECRET_KEY).";
const INTROUVABLE = "Impossible : ce dossier n'existe plus.";

async function secretariat() {
  const moi = await maPersonne();
  return moi?.role === "secretariat" ? moi : null;
}

// Le dossier, seulement s'il est visible par la personne connectée.
async function monDossier(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("dossiers").select("id, prenom").eq("id", id).maybeSingle();
  return data;
}

// Les réponses du formulaire « élève ».
function lireFormulaire(f: FormData) {
  const prenom = String(f.get("prenom") ?? "").trim();
  const nom = String(f.get("nom") ?? "").trim();
  const date_naissance = String(f.get("date_naissance") ?? "");
  const nationalite = String(f.get("nationalite") ?? "francaise") as Nationalite;
  if (!prenom) return { erreur: "Impossible : écris le prénom de l'élève." };
  if (prenom.length > 60 || nom.length > 60) return { erreur: "Impossible : ce nom est trop long." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date_naissance)) {
    return { erreur: "Impossible : indique la date de naissance de l'élève." };
  }
  const age = ageLe(date_naissance, aujourdhuiParis());
  if (age < 14 || age > 100) {
    return { erreur: "Impossible : vérifie la date de naissance (l'élève doit avoir au moins 14 ans)." };
  }
  if (!["francaise", "europeenne", "autre"].includes(nationalite)) {
    return { erreur: "Impossible : choisis la nationalité." };
  }
  return {
    valeurs: {
      prenom,
      nom,
      date_naissance,
      nationalite,
      heberge: f.get("heberge") === "on",
      avis_medical: f.get("avis_medical") === "on",
    },
  };
}

export async function creerDossier(_e: EtatDossier, f: FormData): Promise<EtatDossier> {
  const moi = await secretariat();
  if (!moi) return { erreur: REFUS };
  if (!cleSecreteReglee) return { erreur: CLE_MANQUANTE };
  const lu = lireFormulaire(f);
  if (!lu.valeurs) return { erreur: lu.erreur };

  const { jeton, hash, expire } = nouveauJeton();
  const { data, error } = await creerClientAdmin()
    .from("dossiers")
    .insert({ ...lu.valeurs, auto_ecole_id: moi.autoEcoleId, jeton_hash: hash, lien_expire_le: expire })
    .select("id")
    .single();
  if (error || !data) return { erreur: "Impossible : le dossier n'a pas pu être créé. Réessaie." };

  revalidatePath("/dossiers");
  return {
    succes: `Le dossier de ${lu.valeurs.prenom} est créé. Envoie-lui maintenant ce lien :`,
    lien: await lienEleve(jeton),
    prenom: lu.valeurs.prenom,
    id: data.id,
  };
}

export async function modifierDossier(_e: EtatDossier, f: FormData): Promise<EtatDossier> {
  if (!(await secretariat())) return { erreur: REFUS };
  if (!cleSecreteReglee) return { erreur: CLE_MANQUANTE };
  const dossier = await monDossier(String(f.get("id") ?? ""));
  if (!dossier) return { erreur: INTROUVABLE };
  const lu = lireFormulaire(f);
  if (!lu.valeurs) return { erreur: lu.erreur };

  const { error } = await creerClientAdmin().from("dossiers").update(lu.valeurs).eq("id", dossier.id);
  if (error) return { erreur: "Impossible : la modification n'a pas été enregistrée. Réessaie." };
  await noterChangement(dossier.id);
  revalidatePath(`/dossiers/${dossier.id}`);
  return { succes: "C'est enregistré. La liste des pièces de l'élève est mise à jour." };
}

export async function nouveauLienDossier(_e: EtatDossier, f: FormData): Promise<EtatDossier> {
  if (!(await secretariat())) return { erreur: REFUS };
  if (!cleSecreteReglee) return { erreur: CLE_MANQUANTE };
  const dossier = await monDossier(String(f.get("id") ?? ""));
  if (!dossier) return { erreur: INTROUVABLE };

  // L'ancien lien arrête de marcher.
  const { jeton, hash, expire } = nouveauJeton();
  const { error } = await creerClientAdmin()
    .from("dossiers")
    .update({ jeton_hash: hash, lien_expire_le: expire, maj_le: new Date().toISOString() })
    .eq("id", dossier.id);
  if (error) return { erreur: "Impossible : le lien n'a pas pu être créé. Réessaie." };
  revalidatePath(`/dossiers/${dossier.id}`);
  return {
    succes: `Nouveau lien pour ${dossier.prenom} (l'ancien ne marche plus) :`,
    lien: await lienEleve(jeton),
    prenom: dossier.prenom,
  };
}

async function decider(f: FormData, statut: "validee" | "refusee"): Promise<EtatDossier> {
  if (!(await secretariat())) return { erreur: REFUS };
  if (!cleSecreteReglee) return { erreur: CLE_MANQUANTE };
  const id = Number(f.get("piece"));
  const motif = String(f.get("motif") ?? "").trim();
  if (statut === "refusee" && !motif) {
    return { erreur: "Impossible : écris à l'élève pourquoi la pièce est refusée." };
  }
  if (motif.length > 300) return { erreur: "Impossible : la raison est trop longue (300 caractères)." };

  // La pièce doit être visible par la personne connectée (son auto-école).
  const supabase = await creerClientServeur();
  const { data: piece } = await supabase
    .from("pieces")
    .select("id, dossier_id")
    .eq("id", id)
    .maybeSingle();
  if (!piece) return { erreur: "Impossible : cette pièce n'existe plus (l'élève l'a peut-être renvoyée)." };

  const { error } = await creerClientAdmin()
    .from("pieces")
    .update({
      statut,
      motif: statut === "refusee" ? motif : null,
      verifie_le: new Date().toISOString(),
    })
    .eq("id", piece.id);
  if (error) return { erreur: "Impossible : ce n'est pas enregistré. Réessaie." };
  await noterChangement(piece.dossier_id);
  revalidatePath(`/dossiers/${piece.dossier_id}`);
  return { succes: statut === "validee" ? "Pièce validée." : "Pièce refusée : l'élève verra la raison sur son lien." };
}

export async function validerPiece(_e: EtatDossier, f: FormData) {
  return decider(f, "validee");
}

export async function refuserPiece(_e: EtatDossier, f: FormData) {
  return decider(f, "refusee");
}

export async function supprimerDossier(_e: EtatDossier, f: FormData): Promise<EtatDossier> {
  if (!(await secretariat())) return { erreur: REFUS };
  if (!cleSecreteReglee) return { erreur: CLE_MANQUANTE };
  const dossier = await monDossier(String(f.get("id") ?? ""));
  if (!dossier) return { erreur: INTROUVABLE };
  try {
    await effacerDossier(dossier.id);
  } catch {
    return { erreur: "Impossible : le dossier n'a pas pu être effacé. Réessaie." };
  }
  revalidatePath("/dossiers");
  redirect("/dossiers?efface=1");
}
