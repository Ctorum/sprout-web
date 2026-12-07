import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { getDictionary, hasLocale } from "../dictionaries";
import { SessionGuard } from "../SessionGuard";
import { Shell } from "../Shell";

export default async function AppLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const dict = await getDictionary();

  return (
    <Shell lang={locale} dict={dict}>
      <SessionGuard lang={locale}>{children}</SessionGuard>
    </Shell>
  );
}
