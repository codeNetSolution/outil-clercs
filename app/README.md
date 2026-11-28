# Assistant Notariat

Application web locale pour les clercs de notaire (droit français).

## Fonctionnalités

- **Tableau de bord** : dossiers en cours, échéances à 14 jours, pièces manquantes.
- **Dossiers** : vente, succession, donation. Parties, bien, liste de pièces adaptée au type de dossier, échéances.
- **Frais d'acquisition** : émoluments proportionnels (tarif 2021), remise sur la tranche au-delà de 100 000 €, plafond de 10 %, DMTO (4,50 % ou 5 %, cas du primo-accédant), TPF dans le neuf, CSI, TVA, débours.
- **Succession / donation** : abattements, barèmes de l'art. 777 CGI, rappel fiscal sur 15 ans, handicap, don d'argent (790 G), démembrement (art. 669).
- **Actes et courriers** : modèles avec des champs `{{...}}` pré-remplis depuis le dossier, modèles modifiables, export Word et PDF.

## Lancer l'application

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # tests des calculs
npm run build    # version de production dans dist/
```

## Données

Tout est enregistré dans le `localStorage` du navigateur. Exportez une sauvegarde JSON depuis **Paramètres**.

## Avertissement

Les barèmes se trouvent dans `src/lib/fraisAcquisition.ts` et `src/lib/succession.ts`. Vérifiez-les à chaque loi de finances ou révision du tarif. Les résultats sont des estimations. Les modèles d'actes sont des trames indicatives à faire valider par l'étude.
