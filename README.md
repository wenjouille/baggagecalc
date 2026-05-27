# BaggageCalc

PWA mobile de calcul d'excédent bagage pour l'équipe convoyeurs.  
Fonctionne hors ligne après le premier chargement. Pas de compte, pas de sauvegarde.

## Stack

- **React 18** + **Vite 6**
- **Tailwind CSS 3** — utility-first styling
- **Lucide React** — icônes SVG accessibles
- **vite-plugin-pwa** — service worker + manifest (mode offline)

## Lancer en développement

```bash
cd baggagecalc
npm install
npm run dev
```

→ Ouvrir `http://localhost:5173` dans un navigateur (ou tester sur mobile via l'IP locale).

## Build et déploiement Vercel

```bash
npm run build
```

Le dossier `dist/` est prêt à déployer. Le fichier `vercel.json` est déjà configuré pour le
routing SPA.

Sur Vercel : importer le dépôt → Framework preset **Vite** → Deploy.

---

## Ajouter une compagnie aérienne

Éditer **uniquement** `src/data/airlines.json` — aucune modification de code requise.

```jsonc
// Exemple de nouvelle compagnie à ajouter dans le tableau "airlines"
{
  "id": "ma-compagnie",       // identifiant unique, kebab-case
  "name": "Ma Compagnie",
  "iata": "MC",
  "zones": [
    {
      "id": "europe",
      "name": "Europe",
      "classes": [
        {
          "id": "economy",
          "name": "Economy",
          "allowance": {
            "pieces": 1,                // nombre de bagages inclus
            "totalWeightKg": 23,        // franchise poids totale
            "maxWeightPerPieceKg": 23,  // null = modèle poids total (EK), nombre = modèle pièce (AF)
            "maxLinearCm": 158          // L+l+H max par bagage (cm)
          },
          "excessFee": {
            "currency": "EUR",
            "symbol": "€",
            "type": "perKg",            // "perKg" ou "per5kg"
            "counterRate": 15,          // tarif par kg (ou par tranche 5 kg) au guichet
            "onlineRate": 12,           // requis si type="per5kg" — tarif en ligne
            "onlineDiscountPct": 20,    // % de remise en ligne (utilisé si type="perKg")
            "note": "Tarif indicatif"
          }
        }
      ]
    }
  ]
}
```

### Types de tarification

| `type`   | Description                          | Champs requis                            |
|----------|--------------------------------------|------------------------------------------|
| `perKg`  | Tarif par kg d'excédent              | `counterRate`, `onlineDiscountPct`       |
| `per5kg` | Tarif par tranche de 5 kg            | `counterRate`, `onlineRate`              |

### Modèle d'allocation

| `maxWeightPerPieceKg` | Comportement                                                |
|-----------------------|-------------------------------------------------------------|
| `null`                | Modèle poids total (Emirates) — total bagages vs franchise  |
| `nombre`              | Modèle pièce (Air France) — excédent calculé par bagage     |

---

## Données initiales

| Compagnie   | Classe   | Franchise       | Linéaire max | Excédent guichet  | Remise en ligne |
|-------------|----------|-----------------|-------------|-------------------|-----------------|
| Air France  | Economy  | 1 × 23 kg       | 158 cm      | ~15 €/kg          | −20 %           |
| Air France  | Business | 2 × 32 kg       | 158 cm      | ~15 €/kg          | −20 %           |
| Emirates    | Economy  | 32 kg (2 pièces)| 300 cm      | ~$24/5 kg         | −50 % (~$12)    |
| Emirates    | Business | 40 kg (2 pièces)| 300 cm      | ~$24/5 kg         | −50 % (~$12)    |
| Emirates    | First    | 50 kg (2 pièces)| 300 cm      | ~$24/5 kg         | −50 % (~$12)    |

> ⚠️ Tous les tarifs sont **indicatifs** et varient selon le trajet et les conditions de réservation.
