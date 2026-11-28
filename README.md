<p align="center">
  <img src="app/public/logo.svg" width="96" alt="Logo Assistant Notariat">
</p>

<h1 align="center">Assistant Notariat</h1>

<p align="center">
  Un outil <strong>gratuit</strong> pour faciliter le travail quotidien des clercs de notaire.<br>
  Sans inscription, sans publicité : les données restent sur l'ordinateur de l'utilisateur.
</p>

---

## Utiliser l'application

👉 **[Ouvrir Assistant Notariat](https://codenetsolution.github.io/outil-clercs/)**

Rien à installer : l'application s'ouvre dans le navigateur, sur ordinateur comme sur mobile.

## Fonctionnalités

| Calculs | Suivi et rédaction |
|---|---|
| Frais d'acquisition (taux départementaux officiels DGFiP) | Dossiers : parties, bien, pièces à réunir |
| Plus-value immobilière du vendeur | Délais automatiques (rétractation, prêt, préemption, succession) |
| Prorata de taxe foncière et de charges | Actes et courriers pré-remplis, export Word et PDF |
| Qui hérite ? (dévolution légale) | Tableau de bord des échéances et pièces manquantes |
| Droits de succession et de donation, démembrement | Sauvegarde et restauration des données |

## Confidentialité

- Aucun compte, aucun serveur : l'application est une simple page web.
- Les dossiers sont enregistrés **uniquement dans le navigateur** de l'utilisateur. Rien n'est envoyé sur internet.
- Pas de cookie publicitaire ni de mesure d'audience. Les polices sont intégrées (aucun appel à Google Fonts).

## Avertissement

Les résultats sont des **estimations** fondées sur les textes cités dans l'application (Code civil, CGI, barèmes DGFiP). Ils ne remplacent ni le logiciel de rédaction de l'étude ni la vérification par le notaire. Les modèles d'actes sont des trames indicatives.

Une erreur, une idée ? Utilisez la page **« Signaler / suggérer »** de l'application, ou [ouvrez un ticket](../../issues).

## Pour les développeurs

Application React + TypeScript (Vite), sans serveur. Le code se trouve dans [`app/`](app/).

```bash
cd app
npm install
npm run dev      # http://localhost:5173
npm test         # tests des calculs
npm run build    # version de production dans app/dist
```

Les barèmes sont regroupés dans [`app/src/lib/`](app/src/lib/) (`fraisAcquisition.ts`, `departements.ts`, `succession.ts`, `plusValue.ts`, `delais.ts`…) et couverts par des tests. Chaque publication sur la branche `main` met le site à jour automatiquement (GitHub Actions).

## Licence

Logiciel libre distribué sous licence [GNU GPL v3](LICENSE) : chacun peut l'utiliser, l'étudier, le modifier et le redistribuer, à condition que les versions redistribuées restent libres sous la même licence.
