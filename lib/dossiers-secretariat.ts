import "server-only";
import { COLONNES_DOSSIER, type Dossier, type Piece } from "./dossiers";
import { creerClientServeur } from "./supabase/serveur";

/*
  Lecture des dossiers par le secrétariat connecté. La sécurité de la base
  ne renvoie que les dossiers de SON auto-école (et rien aux moniteurs).
*/
export async function chargerDossiers(id?: string) {
  const supabase = await creerClientServeur();
  let requete = supabase.from("dossiers").select(COLONNES_DOSSIER).order("cree_le", { ascending: false });
  if (id) requete = requete.eq("id", id);
  const { data: dossiers } = await requete;
  const liste = (dossiers ?? []) as unknown as Dossier[];
  const ids = liste.map((d) => d.id);
  const { data: pieces } = ids.length
    ? await supabase.from("pieces").select("*").in("dossier_id", ids)
    : { data: [] };
  const parDossier = new Map<string, Piece[]>();
  for (const p of (pieces ?? []) as Piece[]) {
    parDossier.set(p.dossier_id, [...(parDossier.get(p.dossier_id) ?? []), p]);
  }
  return liste.map((d) => ({ dossier: d, pieces: parDossier.get(d.id) ?? [] }));
}
