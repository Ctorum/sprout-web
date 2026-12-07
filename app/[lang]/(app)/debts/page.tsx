import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { getDictionary, hasLocale } from "../../dictionaries";
import { Entries } from "./Entries";

export default async function DebtsPage() {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const dict = await getDictionary();

  return <Entries lang={locale} dict={dict} />;
}
