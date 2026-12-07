import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { getDictionary, hasLocale } from "../../dictionaries";
import { Accounts } from "./Accounts";

export default async function AccountsPage() {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const dict = await getDictionary();

  return <Accounts lang={locale} dict={dict} />;
}
