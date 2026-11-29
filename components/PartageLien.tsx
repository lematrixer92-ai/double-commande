"use client";

import { useState } from "react";

// Le lien à envoyer (au moniteur, ou à l'élève pour son dossier), avec
// « Partager » (SMS, WhatsApp...), « Envoyer par e-mail » et « Copier ».
// L'e-mail s'ouvre dans la messagerie de la personne (Outlook, Gmail, Mail...),
// déjà rempli : il ne reste qu'à mettre l'adresse et appuyer sur Envoyer.
export default function PartageLien({
  lien,
  prenom,
  texte: texteDonne,
  aide,
  sujet = "Double Commande",
}: {
  lien: string;
  prenom?: string;
  texte?: string;
  aide?: string;
  sujet?: string;
}) {
  const [copie, setCopie] = useState(false);
  const texte =
    texteDonne ??
    `Bonjour${prenom ? ` ${prenom}` : ""}, voici ton lien pour te connecter à Double Commande (l'appli des voitures de l'auto-école) :`;

  async function partager() {
    try {
      await navigator.share({ title: "Double Commande", text: texte, url: lien });
    } catch {
      // partage annulé ou impossible : on garde le bouton « Copier »
    }
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(`${texte} ${lien}`);
      setCopie(true);
    } catch {
      setCopie(false);
    }
  }

  return (
    <div className="partage">
      <p className="partage-lien">{lien}</p>
      <div className="boutons">
        {typeof navigator !== "undefined" && "share" in navigator && (
          <button className="bouton" type="button" onClick={partager}>
            Envoyer le lien
          </button>
        )}
        <a
          className="bouton bouton-secondaire"
          href={`mailto:?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(`${texte}\n\n${lien}`)}`}
        >
          Envoyer par e-mail
        </a>
        <button className="bouton bouton-secondaire" type="button" onClick={copier}>
          {copie ? "Copié !" : "Copier le lien"}
        </button>
      </div>
      <p className="aide">
        {aide ??
          "Le lien ne marche qu'une fois et expire vite : envoie-le tout de suite. S'il ne marche plus, appuie sur « Nouveau lien »."}
      </p>
    </div>
  );
}
