# Stack 3D web — Hédonia studio

## Versions lockées (npm)

| Package | Version | Rôle |
| --- | --- | --- |
| `three` | `0.187.0` | Moteur WebGL |
| `@react-three/fiber` | `9.8.2` | Renderer React 19 → Three |
| `@react-three/drei` | `10.7.9` | Helpers (GLTF, env, shadows, controls) |
| `@types/three` | `0.187.0` | Types TS |

Pairing obligatoire : **Fiber 9 ↔ React 19 ↔ drei 10**. Fiber 8 / drei 9 = React 18 — ne pas mélanger.

## Docs (sources)

- Three.js : https://threejs.org/docs/
- R3F : https://r3f.docs.pmnd.rs/
- Drei : https://drei.docs.pmnd.rs/
- `useGLTF` : https://drei.docs.pmnd.rs/loaders/gltf-use-gltf
- Loading models : https://r3f.docs.pmnd.rs/tutorials/loading-models
- gltfjsx (mesh → JSX) : https://gltf.pmnd.rs/

## Pourquoi ce stack (web product rendering)

1. **three** = standard industrie browser, GLB/glTF, PBR, Draco/Meshopt.
2. **R3F** = scène déclarative, Suspense, pas de `requestAnimationFrame` manuel.
3. **drei** = ce qu’il faut pour mockups packaging sans reinventer :
   - `useGLTF` + `preload` (cache + Draco CDN)
   - `Environment preset="studio"` (reflets PBR)
   - `ContactShadows` / `Stage` (sol produit)
   - `Center` / `Bounds` (cadrage auto)
   - `OrbitControls` (inspect)

Pas de `@google/model-viewer` CDN ici : contrôle scale catalogue, materials, brand UV plus tard.

## Gestion assets fluide

| Besoin | Outil |
| --- | --- |
| Load / cache GLB | `useGLTF` + `useGLTF.preload(url)` |
| Compress | Draco / Meshopt (drei ON par défaut) |
| Clone safe (switch assets) | `scene.clone(true)` dans `useMemo` |
| Brand texture plus tard | `useTexture` + mat overwrite sur `materials.*` |
| Convert GLB → composants | https://gltf.pmnd.rs/ |
| HDR custom | `Environment files="/3d/hdr/….hdr"` |

Assets locaux : `public/3d/chocolate-boxes/*.glb` — servis en `/3d/chocolate-boxes/…`.

## Hors scope (pas installé)

- `three-stdlib` — déjà transitif via drei
- `@react-three/postprocessing` — bloom/DOF : seulement si hero marketing
- `@react-three/rapier` — physique : non
- `leva` — debug UI : non en prod
- Blender MCP / Magnific / Envato — hors reach pour l’instant

## Compréhension courte

Studio `/studio-3d` = **compare shells GLB** vs empreintes catalogue (CC1–4, ART, Signature → rigid ; Privée → magnetic). Scale XZ mockup base ~22 cm. Inserts = grille, Grab3D = mood only.

## Réalisme CGI — vérité cash

R3F + drei = **preview web temps réel**, pas Cycles / Octane / Arnold.

| Niveau | Ce qu’il faut |
| --- | --- |
| Web “produit clean” (actuel+) | Bons GLB + PBR (albedo/normal/rough 2–4k) + HDRI reflets + AO/ombres. **Assets = 80% du look.** |
| CGI pub / catalogue print | Blender Cycles / Octane / Redshift : meshes bevelés, UV dieline brand, textures HQ, lights studio, denoise. Export stills/vidéo — pas le viewport R3F. |
| Temps réel “near CGI” | Même assets HQ + `@react-three/postprocessing` (N8AO, bloom soft) + éventuellement drei `MeshTransmission` etc. Toujours plafonné par la geo mockup. |

**Pourquoi 0 réalisme ressenti :** les GLB Vinish sont des **mockups plats** (placeholders, peu de bevel, pas de grain papier réel brand). Aucun git “couches magiques” ne transforme ça en shoot luxe sans **refaire / remplacer les meshes + textures**.

Prochaine marche utile : Blender (ou GLB HQ pack) — bords chanfreinés, papier/foil UV, insert réel — puis re-drop dans `/public/3d/chocolate-boxes/`.
