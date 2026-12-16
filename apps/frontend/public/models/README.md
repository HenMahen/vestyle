# VESTYLE 3D Lookbook Models (`.glb`)

Place the `.glb` 3D model files generated from **Tripo3D.ai** or **Meshy.ai** inside this folder (`apps/frontend/public/models/`).

## Active 3D Looks (First 2 Flagship Models)

| Look | Slug | Source Photo to Upload | Target `.glb` Filename |
| --- | --- | --- | --- |
| Look 01: Heather Knit Edit | `ivory-silk-look` | `apps/frontend/public/images/catalog/outfit-ivory-silk-look.webp` | `heather-knit-edit.glb` |
| Look 02: Midnight Oxford Edit | `charcoal-tailoring` | `apps/frontend/public/images/catalog/outfit-charcoal-tailoring.webp` | `midnight-oxford-edit.glb` |

## Export Tips (Tripo3D / Meshy.ai)
- Format: **GLB (`.glb`)** with embedded PBR textures.
- Recommended polycount: **20k - 60k triangles** (target file size **3 - 10 MB**) for smooth 60fps mobile & desktop rotation.
- Orientation & scale are normalized automatically by VESTYLE's Three.js viewer (`Box3` auto-center & floor grounding).
