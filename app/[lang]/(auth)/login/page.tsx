import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { getDictionary, hasLocale } from "../../dictionaries";
import { AuthForm } from "../AuthForm";

export default async function LoginPage() {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const dict = await getDictionary();

  return <AuthForm mode="login" lang={locale} dict={dict} />;
}
