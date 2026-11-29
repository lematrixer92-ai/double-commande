/*
  Les dossiers d'inscription des élèves au permis B.

  La liste des pièces vient de la fiche officielle service-public.gouv.fr
  (F2825, « Permis de conduire de catégorie B »). L'appli ne demande à
  chaque élève que les pièces qui le concernent (âge, nationalité,
  hébergement, avis médical).

  Personne ne vérifie automatiquement les documents : c'est le secrétariat
  qui regarde chaque pièce et la valide ou la refuse.
*/

export type Nationalite = "francaise" | "europeenne" | "autre";

export type Dossier = {
  id: string;
  auto_ecole_id: string;
  prenom: string;
  nom: string;
  date_naissance: string;
  nationalite: Nationalite;
  heberge: boolean;
  avis_medical: boolean;
  lien_expire_le: string;
  cree_le: string;
  maj_le: string;
  complet_le: string | null;
};

export type StatutPiece = "envoyee" | "validee" | "refusee";

export type Piece = {
  id: number;
  dossier_id: string;
  type: string;
  chemins: string[];
  envoye_le: string;
  statut: StatutPiece;
  motif: string | null;
  verifie_le: string | null;
};

export type TypePiece = {
  type: string;
  titre: string;
  aide: string;
};

// Colonnes que le secrétariat a le droit de lire (pas le jeton du lien).
export const COLONNES_DOSSIER =
  "id, auto_ecole_id, prenom, nom, date_naissance, nationalite, heberge, avis_medical, lien_expire_le, cree_le, maj_le, complet_le";

// L'espace de stockage privé des photos (Supabase Storage).
export const BUCKET = "dossiers";
export const NOMBRE_MAX_FICHIERS = 3;
export const DUREE_LIEN_JOURS = 14;
// Effacement automatique (RGPD) : photos et dossier.
export const JOURS_APRES_COMPLET = 30;
export const JOURS_SANS_ACTIVITE = 90;

export const NATIONALITES: { valeur: Nationalite; texte: string }[] = [
  { valeur: "francaise", texte: "Française" },
  { valeur: "europeenne", texte: "D'un autre pays de l'Union européenne (ou Suisse)" },
  { valeur: "autre", texte: "D'un autre pays" },
];

const PIECES: Record<string, TypePiece> = {
  identite: {
    type: "identite",
    titre: "Pièce d'identité",
    aide: "Carte d'identité ou passeport en cours de validité. Photographie le recto, puis ajoute le verso.",
  },
  titre_sejour: {
    type: "titre_sejour",
    titre: "Titre de séjour",
    aide: "Ton titre de séjour en cours de validité (recto et verso).",
  },
  domicile: {
    type: "domicile",
    titre: "Justificatif de domicile",
    aide: "Daté de moins de 6 mois : facture d'électricité, de gaz, d'eau, d'internet ou de téléphone fixe, avis d'impôt, quittance de loyer...",
  },
  hebergement_attestation: {
    type: "hebergement_attestation",
    titre: "Attestation d'hébergement",
    aide: "Écrite, datée et signée par la personne qui t'héberge. Son justificatif de domicile va dans « Justificatif de domicile ».",
  },
  hebergement_identite: {
    type: "hebergement_identite",
    titre: "Pièce d'identité de la personne qui t'héberge",
    aide: "Sa carte d'identité ou son passeport.",
  },
  photo: {
    type: "photo",
    titre: "Photo-signature numérique (e-photo)",
    aide: "La planche ou le ticket remis par le photographe ou la cabine agréée ANTS, avec le code bien lisible.",
  },
  assr: {
    type: "assr",
    titre: "ASSR 2 ou ASR",
    aide: "L'attestation scolaire de sécurité routière de 2e niveau (collège) ou l'ASR. Demandée car tu as moins de 21 ans.",
  },
  jdc: {
    type: "jdc",
    titre: "Attestation JDC",
    aide: "Attestation de participation à la Journée défense et citoyenneté (ou d'exemption, ou de recensement si tu ne l'as pas encore faite).",
  },
  identite_parent: {
    type: "identite_parent",
    titre: "Pièce d'identité d'un parent",
    aide: "Carte d'identité ou passeport de ton représentant légal (tu es mineur).",
  },
  avis_medical: {
    type: "avis_medical",
    titre: "Avis médical",
    aide: "Le formulaire cerfa n° 14880 rempli par un médecin agréé.",
  },
};

export function titrePiece(type: string): string {
  return PIECES[type]?.titre ?? type;
}

// L'âge en années révolues, à une date donnée (AAAA-MM-JJ).
export function ageLe(dateNaissance: string, ceJour: string): number {
  const [an, mois, jour] = dateNaissance.split("-").map(Number);
  const [a, m, j] = ceJour.split("-").map(Number);
  let age = a - an;
  if (m < mois || (m === mois && j < jour)) age -= 1;
  return age;
}

// Aujourd'hui à Paris, au format AAAA-MM-JJ.
export function aujourdhuiParis(): string {
  return new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

// Les pièces que CET élève doit fournir, dans l'ordre d'affichage.
export function piecesDemandees(
  d: Pick<Dossier, "date_naissance" | "nationalite" | "heberge" | "avis_medical">,
  ceJour = aujourdhuiParis(),
): TypePiece[] {
  const age = ageLe(d.date_naissance, ceJour);
  const liste: string[] = ["identite"];
  if (d.nationalite === "autre") liste.push("titre_sejour");
  liste.push("domicile");
  if (d.heberge) liste.push("hebergement_attestation", "hebergement_identite");
  liste.push("photo");
  if (age < 21) liste.push("assr");
  if (d.nationalite === "francaise" && age >= 17 && age < 25) liste.push("jdc");
  if (age < 18) liste.push("identite_parent");
  if (d.avis_medical) liste.push("avis_medical");
  return liste.map((t) => PIECES[t]);
}

export function estTypePiece(type: string): boolean {
  return type in PIECES;
}

export type Avancement = {
  demandees: number;
  validees: number;
  aVerifier: number; // envoyées, pas encore regardées
  refusees: number;
  manquantes: number; // rien d'envoyé
  complet: boolean;
};

export function avancement(dossier: Dossier, pieces: Piece[]): Avancement {
  const demandees = piecesDemandees(dossier);
  const parType = new Map(pieces.map((p) => [p.type, p]));
  const a: Avancement = {
    demandees: demandees.length,
    validees: 0,
    aVerifier: 0,
    refusees: 0,
    manquantes: 0,
    complet: false,
  };
  for (const t of demandees) {
    const p = parType.get(t.type);
    if (!p || p.chemins.length === 0) a.manquantes += 1;
    else if (p.statut === "validee") a.validees += 1;
    else if (p.statut === "refusee") a.refusees += 1;
    else a.aVerifier += 1;
  }
  a.complet = a.validees === a.demandees;
  return a;
}

// La date (AAAA-MM-JJ) où le dossier sera effacé automatiquement.
export function dateEffacement(d: Pick<Dossier, "complet_le" | "maj_le">): Date {
  const jour = 24 * 60 * 60 * 1000;
  return d.complet_le
    ? new Date(new Date(d.complet_le).getTime() + JOURS_APRES_COMPLET * jour)
    : new Date(new Date(d.maj_le).getTime() + JOURS_SANS_ACTIVITE * jour);
}

export function dateLongue(date: Date | string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  }).format(typeof date === "string" ? new Date(date) : date);
}
