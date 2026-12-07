import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { getDictionary, hasLocale } from "../../dictionaries";
import { Investments } from "./Investments";

export default async function InvestmentsPage() {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const dict = await getDictionary();

  return <Investments lang={locale} dict={dict} />;
}
