import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { avancement, dateLongue, piecesDemandees } from "@/lib/dossiers";
import { dossierParJeton, piecesDuDossier } from "@/lib/dossiers-serveur";
import EnvoiPiece from "./EnvoiPiece";

/*
  La page de l'élève : il l'ouvre avec le lien envoyé par l'auto-école,
  sans compte ni mot de passe. Il y prend en photo chaque pièce demandée.
*/

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Mon dossier · Double Commande",
  robots: { index: false, follow: false },
};

export default async function PageDossierEleve({
  params,
}: {
  params: Promise<{ jeton: string }>;
}) {
  const { jeton } = await params;
  const dossier = await dossierParJeton(jeton);

  if (!dossier || dossier.expire) {
    return (
      <main className="page">
        <div className="marque">
          <Logo taille={72} />
        </div>
        <section className="carte">
          <h1>Ce lien ne marche plus</h1>
          <p>
            Il a expiré ou il n&apos;est pas complet. Demande un nouveau lien à ton
            auto-école.
          </p>
        </section>
      </main>
    );
  }

  const pieces = await piecesDuDossier(dossier.id);
  const parType = new Map(pieces.map((p) => [p.type, p]));
  const demandees = piecesDemandees(dossier);
  const etat = avancement(dossier, pieces);

  return (
    <main className="page">
      <div className="titre-page">
        <Logo taille={48} />
        <div>
          <p className="ligne-detail">{dossier.auto_ecole_nom}</p>
          <h1>Bonjour {dossier.prenom} !</h1>
        </div>
      </div>

      {etat.complet ? (
        <p className="message message-succes" role="status">
          Ton dossier est complet : toutes les pièces sont validées. Merci !
        </p>
      ) : (
        <section className="carte">
          <h2>Ton dossier pour le permis</h2>
          <p>
            Prends en photo chaque document ci-dessous, à plat, en entier et bien
            éclairé. Un PDF marche aussi. L&apos;auto-école vérifie ensuite chaque
            pièce.
          </p>
          <p className="ligne-detail">
            {etat.validees} pièce{etat.validees > 1 ? "s" : ""} validée
            {etat.validees > 1 ? "s" : ""} sur {etat.demandees}. Lien valable
            jusqu&apos;au {dateLongue(dossier.lien_expire_le)}.
          </p>
        </section>
      )}

      <ul className="pieces">
        {demandees.map((t) => {
          const p = parType.get(t.type);
          return (
            <EnvoiPiece
              key={t.type}
              jeton={jeton}
              type={t.type}
              titre={t.titre}
              aide={t.aide}
              statut={p && p.chemins.length ? p.statut : "manquante"}
              nombre={p?.chemins.length ?? 0}
              motif={p?.motif ?? null}
            />
          );
        })}
      </ul>

      <p className="aide">
        Tes documents sont rangés dans un espace privé, en Europe. Seul le
        secrétariat de {dossier.auto_ecole_nom || "ton auto-école"} peut les voir,
        et ils sont effacés automatiquement après ton inscription.{" "}
        <Link href="/confidentialite">Tes données et tes droits</Link>
      </p>
    </main>
  );
}
