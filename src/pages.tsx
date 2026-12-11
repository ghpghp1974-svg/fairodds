import { lazy, Suspense, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import type { ToolTabId } from "@/components/FairOddsApp";
import type { RouteSeo } from "@/config/site";

const FairOddsApp = lazy(() => import("@/components/FairOddsApp").then((module) => ({ default: module.FairOddsApp })));

export function ToolPage({ seo, tab }: { seo: RouteSeo; tab: ToolTabId }) {
  return (
    <>
      <Seo title={seo.title} description={seo.description} path={seo.path} />
      <Suspense fallback={<div className="min-h-screen bg-slate-50" aria-label="Зареждане" />}>
        <FairOddsApp initialTab={tab} pageHeading={seo.heading} />
      </Suspense>
    </>
  );
}

export function InfoPage({ seo, children }: { seo: RouteSeo; children: ReactNode }) {
  return (
    <>
      <Seo title={seo.title} description={seo.description} path={seo.path} />
      <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <article className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <Link className="text-sm text-emerald-700 hover:underline dark:text-emerald-400" to="/">
            ← Към FairOdds
          </Link>
          <h1 className="mt-8 text-4xl font-bold tracking-tight">{seo.heading}</h1>
          <div className="mt-6 space-y-4 leading-7 text-slate-600 dark:text-slate-300">{children}</div>
        </article>
      </main>
    </>
  );
}

export function ContactPage({ seo }: { seo: RouteSeo }) {
  return (
    <InfoPage seo={seo}>
      <p>За въпроси, предложения и сигнали за проблеми използвайте канала, от който сте получили FairOdds.</p>
      <p>Когато описвате проблем, посочете инструмента, стъпките за възпроизвеждане и браузъра, в който го виждате.</p>
    </InfoPage>
  );
}

export function PrivacyPage({ seo }: { seo: RouteSeo }) {
  return (
    <InfoPage seo={seo}>
      <p>FairOdds съхранява настройките, историята и дневника на залозите локално в браузъра чрез localStorage.</p>
      <p>Данните не се изпращат към външен API от интерфейса на инструмента. Изчистването на данните от браузъра премахва и локално запазената информация.</p>
      <p>FairOdds не поставя рекламни бисквитки и не извършва залози от името на потребителя.</p>
    </InfoPage>
  );
}

export function NotFoundPage({ seo }: { seo: RouteSeo }) {
  return (
    <InfoPage seo={seo}>
      <p>Адресът, който отворихте, не съществува.</p>
      <p>
        <Link className="font-medium text-emerald-700 hover:underline dark:text-emerald-400" to="/">
          Върнете се към началната страница.
        </Link>
      </p>
    </InfoPage>
  );
}
