/** Local preview: builds the site, serves dist/ and rebuilds when sources change. */
import { watch, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { DIST } from "./build.ts";

const ROOT = join(import.meta.dir, "..");
const PORT = Number(process.env.PORT ?? 4321);

/** Builds in a fresh process so edits to src/ take effect, not only content and styles. */
function rebuild() {
  Bun.spawnSync(["bun", "run", join(ROOT, "src/build.ts")], {
    cwd: ROOT,
    stdout: "inherit",
    stderr: "inherit",
  });
}

rebuild();

let timer: ReturnType<typeof setTimeout> | undefined;
for (const dir of ["content", "src", "styles"]) {
  watch(join(ROOT, dir), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 100);
  });
}

Bun.serve({
  port: PORT,
  fetch(req) {
    const path = decodeURIComponent(new URL(req.url).pathname);
    let file = join(DIST, path);
    if (!file.startsWith(DIST)) return new Response("Forbidden", { status: 403 });
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (existsSync(file)) return new Response(Bun.file(file));
    return new Response(Bun.file(join(DIST, "404.html")), { status: 404 });
  },
});

console.log(`Lamp is running at http://localhost:${PORT}/`);
