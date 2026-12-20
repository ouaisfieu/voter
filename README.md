# Voter en connaissance de cause

Site d'information **neutre et sourcé** pour comprendre la crise politique belge de décembre 2026 (chute du gouvernement De Wever le 12 décembre 2026) et voter en connaissance de cause si des élections anticipées ont lieu.

Contenu à jour au **19 décembre 2026**.

## Ce que contient le site

| Page | Contenu |
|---|---|
| `/` | L'essentiel en cinq points, chiffres clés, derniers développements |
| `/crise/` | Chronologie, dernière offre budgétaire, trois récits de la rupture |
| `/enjeux/` | Déficit et dette, indexation, chômage, pensions, fiscalité, mobilisation sociale |
| `/partis/` | Les 12 partis représentés à la Chambre, avec une fiche par parti |
| `/test/` | Test d'affinité : 13 affirmations, positions des 12 partis tirées de leurs programmes, avec la source de chaque position |
| `/comparer/` | Comparateur filtrable des positions (7 thèmes) et des votes à la Chambre |
| `/sondages/` | Derniers sondages par région, historique 2026 et précautions de lecture |
| `/scenarios/` | Affaires courantes, articles 46 et 195, date possible, arithmétique des majorités |
| `/voter/` | Qui vote, vote obligatoire, papier ou électronique, procuration, étranger, checklist |
| `/systeme-electoral/` | Circonscriptions, seuil de 5 %, méthode D'Hondt (avec simulateur), formation du gouvernement |
| `/s-informer/`, `/lexique/`, `/methode/` | Ressources, lexique, méthode, points à vérifier et liste complète des sources |

Le rapport de recherche complet qui sert de base au contenu est dans [`docs/recherche-crise-politique-belge-2026.md`](docs/recherche-crise-politique-belge-2026.md).

## Principes éditoriaux

- Aucune consigne de vote ; même structure pour chaque parti ; ordre alphabétique par groupe linguistique ; aucune couleur partisane.
- Chaque information renvoie à une source datée. Les sources fragiles (titre seul, source anonyme, partisane ou unique) sont signalées.
- Quand rien n'a été trouvé, le site écrit « ND » plutôt que de deviner.

## Architecture (JAMstack)

- Générateur statique : [Eleventy](https://www.11ty.dev/) 3, gabarits Nunjucks.
- **Contenu sous forme de données** dans `src/_data/` : la plupart des mises à jour se font sans toucher au HTML.
- JavaScript minimal et facultatif (menu, thème, filtres, comparateur, simulateur D'Hondt, test d'affinité) : tout le contenu reste lisible sans JavaScript. Les réponses au test restent dans le navigateur (`localStorage`).
- Déploiement automatique sur GitHub Pages via GitHub Actions à chaque push sur `main`.

```
src/
  _data/
    site.json          date de mise à jour, URL, titre
    sources.json       toutes les sources (citées par identifiant)
    partis.json        fiches des partis : présidence, sièges, rôle dans la crise, positions, votes, sondages
    themes.json        thèmes du comparateur
    votes.json         textes votés à la Chambre
    chronologie.json   chronologie de la crise
    sondages.json      sondages par région
    lexique.json       lexique
    test.json          test d'affinité : affirmations et position codée de chaque parti (+1, 0, -1 ou null) avec sa base et ses sources
    verifier.json      points vérifiés et points encore ouverts
  _includes/           gabarits et macros
  assets/              CSS et JavaScript
  *.njk                pages
scripts/check-links.mjs   vérification des liens internes et des ancres
```

## Développement

```bash
npm install
npm start            # serveur local avec rechargement : http://localhost:8080
npm run build        # génère _site/
npm run check        # vérifie les liens internes du site généré
```

Pour simuler la publication GitHub Pages (préfixe `/voter/`) :

```bash
PATH_PREFIX=/voter/ npm run build && PATH_PREFIX=/voter/ npm run check
```

## Mettre à jour le contenu

1. **Nouvelle source** : ajoutez une entrée dans `src/_data/sources.json` (`id`, `media`, `date`, `titre`, `url`, et `fiabilite` si la source est fragile). Citez-la ensuite avec `{% cite "id" %}` dans une page, ou dans un champ `src` des données.
2. **Nouvel événement** : ajoutez-le dans `src/_data/chronologie.json` (`"important": true` pour le mettre en avant).
3. **Nouvelle position d'un parti** : modifiez `positions` dans `src/_data/partis.json`. Pour le test d'affinité, modifiez `positions` dans `src/_data/test.json` (`pos` : 1 d'accord, 0 nuancé, -1 pas d'accord, `null` introuvable ; `base` : programme, site, comparatif, vote ou declaration). Quand les partis publieront leurs programmes pour 2027, c'est là qu'il faudra les reporter.
4. **Nouveau sondage** : ajoutez une ligne dans `historique` et mettez à jour `dernier` dans `src/_data/sondages.json`.
5. **Changez la date** dans `src/_data/site.json` (`updated`, `updatedLabel`).

Une source inconnue fait échouer la construction, ce qui évite les citations cassées.

## Publication

Le workflow `.github/workflows/deploy.yml` construit, vérifie et publie le site sur GitHub Pages. Dans les réglages du dépôt, **Settings → Pages → Build and deployment → Source** doit être réglé sur **GitHub Actions**.

## Licence

Code sous licence MIT. Les citations et extraits restent la propriété de leurs auteurs et sont reproduits à des fins d'information, avec lien vers la source.
