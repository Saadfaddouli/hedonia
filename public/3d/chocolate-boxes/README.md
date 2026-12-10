# Chocolate boxes — GLB locaux (free first)

Réf cible : plateau rectangulaire **grille 2×6 (12 cases)** + **couvercle séparé** (type mockup TRUE CHOCO).

**Pas Blender from 0 en premier.** On part d’assets free → brand (UV / retexture) → Blender seulement pour adapter la grille.

## Classement vs ta ref

| Fichier | Forme | Proche ref ? | Licence | Branding |
|---|---|---|---|---|
| `rigid-gift-box-mockup.glb` | Boîte rigide + **couvercle à côté** + tissue | Forme packaging OK, **pas de grille 12** | CC BY 4.0 (créditer vinish.dev) | **Oui** — UV dieline `Print` |
| `magnetic-flap-box-mockup.glb` | Livre / flap ouvert + insert | Ouvert OK | CC BY 4.0 | Oui — UV dieline |
| `mailer-box-mockup.glb` | Mailer couvercle ouvert | Packaging générique | CC BY 4.0 | Oui — UV dieline |
| `fitted-bonbon-box.glb` | Boîte + **vraie grille** 6 bonbons | Grille réelle, 6 cases ≠ 12 | CC0 | Retexture mesh |
| `gift-box-insert-6.glb` | Insert carton **6 compartiments** | Separators OK, pas le lid | CC0 | Matériaux simples |
| `shell-mould-tray-12-factory.glb` | Plateau **12 alvéoles** | **12 slots** (usine, pas luxe) | CC0 | Low-poly |
| `chocolate-truffle-box-grab3d.glb` | Boîte **ouverte**, lid articulé, 9 cups | Scène produit réaliste, pas 2×6 | CC0 | Peu mockup-clean |
| `praline-shell-tray-15.glb` | Plateau 15 coques | Remplissage | CC0 | — |
| `crate-finished-boxes.glb` | Caisse + boîtes lisses | Props stack | CC0 | Faces blank |

## Sources

- Vinish mockups : https://vinish.dev/free-3d-models/box-mockups  
- 3DAssets.dev : fitted bonbon / inserts / factory trays (CC0 CDN)  
- Grab3D : https://grab3d.com/models/food/chocolate-truffle-box/ (`/api/v1/models/chocolate-truffle-box.json`)  
- Envato (liens Saad) = **payant**, pas free — garder pour achat si besoin de match exact 2×6 premium.

## Pipeline brand (recommandé)

1. **Mockup UV** = `rigid-gift-box-mockup.glb` ou `magnetic-flap-box-mockup.glb`  
   → peindre dieline (logo Hédonia / catalogue) → swap texture `Print`.
2. **Grille** = `gift-box-insert-6.glb` ou `fitted-bonbon-box.glb` (puis scale / duplicate cases en Blender si 12).
3. **Combo luxe** = rigid lid + insert grille + chocolats catalogue en props.
4. **Maker paid/credits** (si free insuffisant) : Magnific `models3d_generate` / `models3d_retexture` depuis photo boîte Hédonia ; Blender MCP `generate_3d` = last resort (crédits).

## HQ Blender (script)

```bash
"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe" --background --python scripts/upgrade-shell-glbs.py
```

Sortie : `hq/*-hq.glb` (bevel + papier PBR). Studio pointe dessus pour rigid / magnetic / mailer.

## Next

- [x] Shells HQ Blender + R3F N8AO  
- [ ] UV brand Paisley / wordmark sur dieline  
- [ ] Adapter grille 12 cases (insert)  
- [ ] Remplacer geo mockup par pack premium si besoin print CGI
