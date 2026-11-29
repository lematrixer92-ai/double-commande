import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { JOURS_APRES_COMPLET, JOURS_SANS_ACTIVITE } from "@/lib/dossiers";
import { JOURS_CONSERVATION_EXAMEN } from "@/lib/examens";

export const metadata: Metadata = { title: "Tes données · Double Commande" };

/*
  La page RGPD : quelles données sont gardées, pourquoi, combien de temps,
  et comment les faire effacer. Ouverte à tous, sans connexion.
*/
export default function PageConfidentialite() {
  return (
    <main className="page">
      <div className="titre-page">
        <Logo taille={48} />
        <h1>Tes données et tes droits</h1>
      </div>

      <section className="carte">
        <h2>Qui est responsable ?</h2>
        <p>
          Chaque auto-école qui utilise Double Commande est responsable des données
          de ses moniteurs et de ses élèves. Pour toute question, ou pour faire
          effacer tes données, adresse-toi au secrétariat de ton auto-école.
        </p>
      </section>

      <section className="carte">
        <h2>Où sont les données ?</h2>
        <p>
          Les données sont stockées en Europe (Supabase, en Irlande). Le site est
          servi par Vercel. Une auto-école ne voit jamais les données d&apos;une
          autre.
        </p>
      </section>

      <section className="carte">
        <h2>Pour les moniteurs et le secrétariat</h2>
        <ul className="liste-texte">
          <li>
            <strong>Ton compte</strong> (prénom, nom, adresse e-mail, rôle) : pour te
            connecter. Gardé tant que tu travailles avec l&apos;auto-école.
          </li>
          <li>
            <strong>Qui a pris quelle voiture ou quelle carte, et quand</strong>,
            les problèmes signalés, les pleins et les lavages : pour savoir où
            sont les voitures et éviter les oublis.
          </li>
          <li>
            <strong>Les messages du mini chat</strong>.
          </li>
          <li>
            <strong>Ton appareil pour les notifications</strong> (une adresse
            technique, sans ta position) : effacé quand tu te déconnectes.
          </li>
        </ul>
        <p>
          L&apos;historique et les messages sont effacés automatiquement au bout
          d&apos;un an. Quand le secrétariat supprime le compte d&apos;un moniteur, ses
          messages et ses appareils sont effacés, et sa voiture et sa carte sont
          rendues.
        </p>
      </section>

      <section className="carte">
        <h2>Pour les élèves : le dossier d&apos;inscription</h2>
        <ul className="liste-texte">
          <li>
            <strong>Ton prénom, ton nom, ta date de naissance, ta nationalité</strong>{" "}
            et ta situation (hébergé, avis médical) : pour savoir quelles pièces te
            demander.
          </li>
          <li>
            <strong>Les photos ou PDF de tes documents</strong> (pièce
            d&apos;identité, justificatif de domicile, e-photo, ASSR, JDC...) : pour
            que l&apos;auto-école prépare ton inscription au permis auprès de
            l&apos;ANTS.
          </li>
        </ul>
        <p>
          Tes documents sont rangés dans un espace privé : ils n&apos;ont pas
          d&apos;adresse publique. Seul le secrétariat de ton auto-école peut les
          voir. Les moniteurs ne les voient pas. Aucun programme ne les analyse :
          c&apos;est une personne du secrétariat qui les vérifie.
        </p>
        <p>
          Ton dossier et tes photos sont effacés automatiquement{" "}
          {JOURS_APRES_COMPLET} jours après que ton dossier est complet, ou après{" "}
          {JOURS_SANS_ACTIVITE} jours sans nouvelle pièce. Le secrétariat peut
          aussi les effacer tout de suite, à ta demande.
        </p>
      </section>

      <section className="carte">
        <h2>Pour les élèves : le planning des examens</h2>
        <p>
          Pour organiser ton examen de conduite, le secrétariat note ton nom, la
          date, l&apos;heure et le lieu de l&apos;examen, le moniteur qui
          t&apos;accompagne, et deux cases : tes heures sont-elles payées, et
          déclarées sur ENPC. Seul le secrétariat voit ce planning. Chaque examen
          est effacé automatiquement {JOURS_CONSERVATION_EXAMEN} jours après sa date.
        </p>
      </section>

      <section className="carte">
        <h2>Tes droits</h2>
        <p>
          Tu peux demander à voir, corriger ou effacer tes données. Demande-le au
          secrétariat de ton auto-école. Si tu n&apos;obtiens pas de réponse, tu peux
          contacter la CNIL (cnil.fr).
        </p>
      </section>

      <Link href="/" className="lien-bouton">
        Retour
      </Link>
    </main>
  );
}
