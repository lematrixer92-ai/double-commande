// (Ce fichier sert aussi dans le navigateur : il ne lit pas la base.)
function aujourdhui(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

function joursEntre(debut: string, fin: string): number {
  return Math.round((Date.parse(fin) - Date.parse(debut)) / 86_400_000);
}

/*
  Le planning des examens de conduite (rempli par le secrétariat).
  Deux cases aident la secrétaire avant chaque examen :
  - les heures de conduite de l'élève sont-elles PAYÉES ?
  - sont-elles SAISIES sur ENPC (le logiciel où on les déclare pour la préfecture) ?
  S'il manque l'une des deux à 7 jours ou moins de l'examen, une alerte apparaît.
*/

export const NOM_LOGICIEL = "ENPC";
export const JOURS_ALERTE_EXAMEN = 7;
// RGPD : un examen passé est effacé au bout de 90 jours.
export const JOURS_CONSERVATION_EXAMEN = 90;

export type Examen = {
  id: string;
  date_examen: string; // AAAA-MM-JJ
  heure: string | null; // HH:MM:SS
  lieu: string;
  eleve: string;
  moniteur_id: string | null;
  heures_payees: boolean;
  heures_saisies: boolean;
  notes: string | null;
};

export type Moniteur = { id: string; prenom: string; nom: string };

// Ce qui manque encore avant l'examen.
export function manques(e: Pick<Examen, "heures_payees" | "heures_saisies">): string[] {
  const liste: string[] = [];
  if (!e.heures_payees) liste.push("heures pas encore payées");
  if (!e.heures_saisies) liste.push(`heures pas saisies sur ${NOM_LOGICIEL}`);
  return liste;
}

// Vrai si l'examen est dans 7 jours ou moins et qu'il manque quelque chose.
export function enAlerte(e: Examen, ceJour = aujourdhui()): boolean {
  const jours = joursEntre(ceJour, e.date_examen);
  return jours >= 0 && jours <= JOURS_ALERTE_EXAMEN && manques(e).length > 0;
}

// « 9h30 », ou rien si l'heure n'est pas notée.
export function heureCourte(heure: string | null): string {
  if (!heure) return "";
  const [h, m] = heure.split(":");
  return `${Number(h)}h${m}`;
}

function enDate(jour: string): Date {
  return new Date(`${jour}T12:00:00Z`);
}

// « mercredi 3 décembre »
export function jourLong(jour: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(enDate(jour));
}

// « aujourd'hui », « demain », « dans 5 jours », « il y a 3 jours »
export function dansCombien(jour: string, ceJour = aujourdhui()): string {
  const n = joursEntre(ceJour, jour);
  if (n === 0) return "aujourd'hui";
  if (n === 1) return "demain";
  if (n === -1) return "hier";
  return n > 0 ? `dans ${n} jours` : `il y a ${-n} jours`;
}

// Le lundi de la semaine d'une date (AAAA-MM-JJ).
export function lundiDe(jour: string): string {
  const d = enDate(jour);
  const decalage = (d.getUTCDay() + 6) % 7; // lundi = 0
  d.setUTCDate(d.getUTCDate() - decalage);
  return d.toISOString().slice(0, 10);
}

// « Semaine du lundi 30 novembre », « Cette semaine », « La semaine prochaine »
export function titreSemaine(lundi: string, ceJour = aujourdhui()): string {
  const ecart = joursEntre(lundiDe(ceJour), lundi) / 7;
  if (ecart === 0) return "Cette semaine";
  if (ecart === 1) return "La semaine prochaine";
  return `Semaine du ${jourLong(lundi)}`;
}

// Les examens rangés par semaine, puis par jour.
export function parSemaine(examens: Examen[]) {
  const semaines: { lundi: string; jours: { jour: string; examens: Examen[] }[] }[] = [];
  for (const e of examens) {
    const lundi = lundiDe(e.date_examen);
    let s = semaines.find((x) => x.lundi === lundi);
    if (!s) semaines.push((s = { lundi, jours: [] }));
    let j = s.jours.find((x) => x.jour === e.date_examen);
    if (!j) s.jours.push((j = { jour: e.date_examen, examens: [] }));
    j.examens.push(e);
  }
  return semaines;
}
