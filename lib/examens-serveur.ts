import "server-only";
import { enAlerte, type Examen, type Moniteur } from "./examens";
import { aujourdhui } from "./flotte";
import { creerClientServeur } from "./supabase/serveur";

// Lecture du planning des examens (avec les règles de sécurité de la base).

const COLONNES =
  "id, date_examen, heure, lieu, eleve, moniteur_id, heures_payees, heures_saisies, notes";

// Tous les examens de l'auto-école, du plus proche au plus lointain.
export async function chargerExamens(): Promise<Examen[]> {
  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("examens")
    .select(COLONNES)
    .order("date_examen")
    .order("heure", { nullsFirst: false });
  return (data ?? []) as Examen[];
}

export async function chargerExamen(id: string): Promise<Examen | null> {
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("examens").select(COLONNES).eq("id", id).maybeSingle();
  return (data as Examen | null) ?? null;
}

export async function chargerMoniteurs(): Promise<Moniteur[]> {
  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("personnes")
    .select("id, prenom, nom")
    .eq("role", "moniteur")
    .order("prenom");
  return (data ?? []) as Moniteur[];
}

// Le nombre d'examens en alerte (pour l'accueil et « À faire »).
export async function compterExamensEnAlerte(): Promise<number> {
  const ceJour = aujourdhui();
  return (await chargerExamens()).filter((e) => enAlerte(e, ceJour)).length;
}
