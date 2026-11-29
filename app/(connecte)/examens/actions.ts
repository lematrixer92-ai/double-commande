"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { erreurDeLaBase, type EtatFormulaire } from "@/lib/erreurs";
import { maPersonne } from "@/lib/session";
import { creerClientServeur } from "@/lib/supabase/serveur";

/*
  Ajouter, modifier, supprimer un examen, et cocher les deux cases
  (heures payées, heures saisies sur ENPC). Seul le secrétariat peut le
  faire : la base le vérifie aussi (règles de sécurité).
*/

const REFUS = "Impossible : seul le secrétariat peut gérer le planning des examens.";

function texte(formulaire: FormData, nom: string): string {
  return String(formulaire.get(nom) ?? "").trim();
}

export async function enregistrerExamen(
  _etat: EtatFormulaire,
  formulaire: FormData,
): Promise<EtatFormulaire> {
  const moi = await maPersonne();
  if (moi?.role !== "secretariat") return { erreur: REFUS };

  const id = texte(formulaire, "id");
  const date = texte(formulaire, "date_examen");
  const heure = texte(formulaire, "heure");
  const eleve = texte(formulaire, "eleve");
  const lieu = texte(formulaire, "lieu");
  const moniteur = texte(formulaire, "moniteur_id");
  const notes = texte(formulaire, "notes");

  if (!eleve) return { erreur: "Impossible : écris le nom de l'élève." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { erreur: "Impossible : choisis la date de l'examen." };
  if (heure && !/^\d{2}:\d{2}$/.test(heure)) return { erreur: "Impossible : l'heure n'est pas valide." };
  if (!lieu) return { erreur: "Impossible : écris le lieu de l'examen (ex. : centre de Rungis)." };
  if (notes.length > 500) return { erreur: "Impossible : la note est trop longue (500 caractères au plus)." };

  const fiche = {
    date_examen: date,
    heure: heure || null,
    eleve: eleve.slice(0, 120),
    lieu: lieu.slice(0, 120),
    moniteur_id: moniteur || null,
    heures_payees: formulaire.get("heures_payees") === "on",
    heures_saisies: formulaire.get("heures_saisies") === "on",
    notes: notes || null,
  };

  const supabase = await creerClientServeur();
  const { error } = id
    ? await supabase.from("examens").update(fiche).eq("id", id)
    : await supabase.from("examens").insert(fiche);
  if (error) return { erreur: erreurDeLaBase(error) };

  revalidatePath("/", "layout");
  redirect(id ? "/examens?modifie=1" : "/examens?ajoute=1");
}

// Les deux cases, cochées directement depuis le planning.
export async function cocherExamen(
  _etat: EtatFormulaire,
  formulaire: FormData,
): Promise<EtatFormulaire> {
  const moi = await maPersonne();
  if (moi?.role !== "secretariat") return { erreur: REFUS };

  const id = texte(formulaire, "id");
  const colonne = texte(formulaire, "case");
  if (colonne !== "heures_payees" && colonne !== "heures_saisies") {
    return { erreur: "Impossible : case inconnue." };
  }
  const valeur = formulaire.get("valeur") === "true";

  const supabase = await creerClientServeur();
  const { error } = await supabase.from("examens").update({ [colonne]: valeur }).eq("id", id);
  if (error) return { erreur: erreurDeLaBase(error) };

  revalidatePath("/", "layout");
  return {};
}

export async function supprimerExamen(
  _etat: EtatFormulaire,
  formulaire: FormData,
): Promise<EtatFormulaire> {
  const moi = await maPersonne();
  if (moi?.role !== "secretariat") return { erreur: REFUS };

  const supabase = await creerClientServeur();
  const { error } = await supabase.from("examens").delete().eq("id", texte(formulaire, "id"));
  if (error) return { erreur: erreurDeLaBase(error) };

  revalidatePath("/", "layout");
  redirect("/examens?supprime=1");
}
