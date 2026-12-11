import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import { ContactPage, InfoPage, NotFoundPage, ToolPage, PrivacyPage } from "@/pages";
import { NOT_FOUND_SEO, ROUTES } from "@/config/site";

const [home, value, compare, accumulator, tracker, model, dailySheet, contact, privacy] = ROUTES;

const router = createBrowserRouter([
  { path: "/", element: <ToolPage seo={home} tab="calc" /> },
  { path: "/kalkulator/stoynost", element: <ToolPage seo={value} tab="value" /> },
  { path: "/sravnenie", element: <ToolPage seo={compare} tab="compare" /> },
  { path: "/kalkulator/kombiniran-zalog", element: <ToolPage seo={accumulator} tab="acc" /> },
  { path: "/prosledyavane", element: <ToolPage seo={tracker} tab="bets" /> },
  { path: "/model", element: <ToolPage seo={model} tab="poisson" /> },
  { path: "/dnevnik", element: <ToolPage seo={dailySheet} tab="sheet" /> },
  { path: "/kontakt", element: <ContactPage seo={contact} /> },
  { path: "/poveritelnost", element: <PrivacyPage seo={privacy} /> },
  { path: "/404", element: <NotFoundPage seo={NOT_FOUND_SEO} /> },
  { path: "*", element: <Navigate to="/404" replace /> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
