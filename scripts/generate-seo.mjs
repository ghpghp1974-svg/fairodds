import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const siteUrl = "https://fairodds.vercel.app";
const routes = [
  "/",
  "/kalkulator/stoynost",
  "/sravnenie",
  "/kalkulator/kombiniran-zalog",
  "/prosledyavane",
  "/model",
  "/dnevnik",
  "/kontakt",
  "/poveritelnost",
];

const root = resolve(process.cwd());
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`).join("\n")}
</urlset>
`;

await mkdir(resolve(root, "public"), { recursive: true });
await writeFile(resolve(root, "public/sitemap.xml"), sitemap);
await writeFile(resolve(root, "public/robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
