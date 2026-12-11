import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import puppeteer from "puppeteer";

const routes = [
  ["/", "Калкулатор за марж и справедливи коефициенти — FairOdds"],
  ["/kalkulator/stoynost", "Калкулатор за EV и Kelly — търсач на стойност"],
  ["/sravnenie", "Сравнение на коефициенти между букмейкъри"],
  ["/kalkulator/kombiniran-zalog", "Калкулатор за комбиниран залог"],
  ["/prosledyavane", "Проследяване на залози"],
  ["/model", "Модел за прогнозна вероятност"],
  ["/dnevnik", "Дневен лист с анализи"],
  ["/kontakt", "Контакт — FairOdds"],
  ["/poveritelnost", "Поверителност и бисквитки — FairOdds"],
  ["/404", "Страницата не е намерена — FairOdds"],
];

const port = 4173;
const server = spawn("npm", ["run", "preview", "--", "--host", "127.0.0.1", "--port", String(port)], {
  stdio: "ignore",
  shell: process.platform === "win32",
});

const wait = (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
try {
  await wait(1500);
  const browser = await puppeteer.launch({
  ...(process.env.PUPPETEER_EXECUTABLE_PATH
    ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH }
    : {}),
  headless: true,
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});
  const page = await browser.newPage();
  for (const [route, title] of routes) {
    await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: "networkidle0" });
    await page.waitForSelector("h1");
    await page.waitForFunction((expectedTitle) => document.title === expectedTitle, {}, title);
    const html = await page.content();
    const outputDir = resolve(process.cwd(), "dist", route.slice(1));
    await mkdir(outputDir, { recursive: true });
    await writeFile(resolve(outputDir, "index.html"), `<!doctype html>\n${html}`);
  }
  await browser.close();
} finally {
  server.kill("SIGTERM");
}

await readFile(resolve(process.cwd(), "dist/index.html"));
