// Manifeste publié (paquets des releases, AMO) : celui du dépôt sans l'aperçu
// Vercel de la branche de test. Le dossier extension/ le garde, pour essayer
// l'extension chargée à la main sur l'aperçu ; les paquets publiés ne
// connaissent que le site (le content script, les accès d'hôte, et donc les
// origines que l'arrière-plan et la fenêtre en lisent).
//
//   node extension/dev/release.mjs <dossier du paquet>
//
// réécrit le manifest.json de ce dossier (workflow « Extension », paquet
// Chrome ; build-firefox.mjs l'applique au paquet Firefox).
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Aperçu Cloudflare Pages de la branche de test (avant le 21/11/2026 :
// l'aperçu Vercel, test2-git-test-17d298-mxfia19s-projects.vercel.app).
export const PREVIEW_ORIGIN = "https://test-17d298.twitchunblock-web.pages.dev";
// Aperçu de la branche de la nouvelle interface : essais seulement, comme le précédent.
export const PREVIEW_ORIGINS = [PREVIEW_ORIGIN, "https://nouvelle-interface.twitchunblock-web.pages.dev"];

/** Manifeste du dépôt → manifeste publié : rien des aperçus. */
export function publishedManifest(m) {
  const keep = (p) => typeof p === "string" && !PREVIEW_ORIGINS.some((o) => p.startsWith(o + "/"));
  return {
    ...m,
    content_scripts: (m.content_scripts || []).map((c) => ({ ...c, matches: (c.matches || []).filter(keep) })),
    host_permissions: (m.host_permissions || []).filter(keep)
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("usage : node extension/dev/release.mjs <dossier du paquet>");
    process.exit(2);
  }
  const path = join(resolve(dir), "manifest.json");
  const manifest = publishedManifest(JSON.parse(readFileSync(path, "utf8")));
  if (PREVIEW_ORIGINS.some((o) => JSON.stringify(manifest).includes(new URL(o).host))) {
    console.error("::error::un aperçu est encore dans le manifeste publié");
    process.exit(1);
  }
  writeFileSync(path, JSON.stringify(manifest, null, 2) + "\n");
  console.log("Manifeste publié écrit dans " + path);
}
