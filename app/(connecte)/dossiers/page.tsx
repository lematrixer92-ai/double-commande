import type { Metadata } from "next";
import Link from "next/link";
import PageLarge from "@/components/PageLarge";
import { ageLe, avancement, aujourdhuiParis, dateEffacement, dateLongue } from "@/lib/dossiers";
import { chargerDossiers } from "@/lib/dossiers-secretariat";
import { exigerSecretariat } from "@/lib/session";

export const metadata: Metadata = { title: "Dossiers des élèves · Double Commande" };

export default async function PageDossiers({
  searchParams,
}: {
  searchParams: Promise<{ efface?: string }>;
}) {
  await exigerSecretariat();
  const { efface } = await searchParams;
  const tous = (await chargerDossiers()).map((x) => ({ ...x, etat: avancement(x.dossier, x.pieces) }));
  const jour = aujourdhuiParis();

  const groupes = [
    {
      titre: "À vérifier",
      aide: "L'élève a envoyé des pièces : regarde-les et valide ou refuse.",
      dossiers: tous.filter((x) => !x.etat.complet && x.etat.aVerifier > 0),
    },
    {
      titre: "En attente de l'élève",
      aide: "Il manque des pièces, ou des pièces sont à refaire.",
      dossiers: tous.filter((x) => !x.etat.complet && x.etat.aVerifier === 0),
    },
    {
      titre: "Complets",
      aide: "Toutes les pièces sont validées.",
      dossiers: tous.filter((x) => x.etat.complet),
    },
  ];

  return (
    <>
      <PageLarge taille="moyenne" />
      <div className="titre-page">
        <h1>Dossiers des élèves</h1>
      </div>

      {efface && (
        <p className="message message-succes" role="status">
          Le dossier et toutes ses photos sont effacés.
        </p>
      )}

      <Link href="/dossiers/nouveau" className="bouton">
        Nouveau dossier
      </Link>

      {tous.length === 0 && (
        <section className="carte">
          <p>
            Aucun dossier pour l&apos;instant. Crée un dossier pour envoyer à un
            élève le lien où il prend en photo ses documents.
          </p>
        </section>
      )}

      {groupes
        .filter((g) => g.dossiers.length > 0)
        .map((g) => (
          <section key={g.titre} className="carte">
            <h2>
              {g.titre} ({g.dossiers.length})
            </h2>
            <p className="aide">{g.aide}</p>
            <ul className="lignes">
              {g.dossiers.map(({ dossier: d, etat }) => (
                <li key={d.id} className="ligne">
                  <Link href={`/dossiers/${d.id}`} className="ligne-lien">
                    <p className="ligne-nom">
                      {d.prenom} {d.nom}{" "}
                      <span className="ligne-detail">({ageLe(d.date_naissance, jour)} ans)</span>
                    </p>
                    <p className="ligne-detail">
                      {etat.complet
                        ? `Complet. Effacé automatiquement le ${dateLongue(dateEffacement(d))}.`
                        : [
                            `${etat.validees} sur ${etat.demandees} validée${etat.validees > 1 ? "s" : ""}`,
                            etat.aVerifier ? `${etat.aVerifier} à vérifier` : "",
                            etat.refusees ? `${etat.refusees} à refaire` : "",
                            etat.manquantes ? `${etat.manquantes} manquante${etat.manquantes > 1 ? "s" : ""}` : "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

      <p className="aide">
        Les dossiers sont effacés automatiquement (photos comprises) 30 jours
        après être complets, ou après 90 jours sans nouvelle pièce.
      </p>
    </>
  );
}
