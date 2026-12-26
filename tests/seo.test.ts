/** Builds with a site address, as the deployment does, and checks what search engines read. */
import { beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = mkdtempSync(join(tmpdir(), "lamp-seo-"));
const read = (file: string) => readFileSync(join(out, file), "utf8");
const URL_ROOT = "https://example.org/lamp/";

/** The JSON-LD of a page, parsed. */
function data(file: string) {
  const json = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(read(file))?.[1];
  return JSON.parse(json ?? "null");
}

beforeAll(() => {
  // A separate process, because the address is read once from the environment.
  const run = Bun.spawnSync(
    [
      process.execPath,
      "-e",
      `const { build } = await import("./src/build.ts"); const { errors } = build(${JSON.stringify(out)}); if (errors.length) throw new Error(errors.join());`,
    ],
    {
      cwd: join(import.meta.dir, ".."),
      env: { ...process.env, SITE_URL: "https://example.org", BASE_PATH: "/lamp/" },
    },
  );
  expect(run.stderr.toString()).toBe("");
  expect(run.exitCode).toBe(0);
});

describe("search engines and assistants", () => {
  test("robots.txt points to the sitemap", () => {
    expect(read("robots.txt")).toContain(`Sitemap: ${URL_ROOT}sitemap.xml`);
  });

  test("every page in the sitemap has its own address and description", () => {
    const urls = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]!);
    expect(urls.length).toBeGreaterThan(50);
    const descriptions = urls.map((url) => {
      const html = read(`${url.slice(URL_ROOT.length)}index.html`);
      expect(html, url).toContain(`<link rel="canonical" href="${url}" />`);
      return /<meta name="description" content="(.*?)"/.exec(html)?.[1];
    });
    expect(new Set(descriptions).size).toBe(urls.length);
  });

  test("the 404 page is kept out of search results", () => {
    expect(read("404.html")).toContain('<meta name="robots" content="noindex" />');
    expect(read("404.html")).not.toContain('rel="canonical"');
  });

  test("entries carry structured data", () => {
    const [article, crumbs] = data("parables/the-prodigal-son/index.html")["@graph"];
    expect(article.headline).toBe("The Prodigal Son");
    expect(article.url).toBe(`${URL_ROOT}parables/the-prodigal-son/`);
    expect(crumbs.itemListElement).toHaveLength(3);
    expect(data("index.html")["@graph"][0]["@type"]).toBe("WebSite");
  });

  test("llms.txt links to the entries", () => {
    expect(read("llms.txt")).toContain(`[The Prodigal Son](${URL_ROOT}parables/the-prodigal-son/)`);
  });
});
