import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { getDictionary, hasLocale } from "../dictionaries";
import { Brand, Preferences } from "../Preferences";

export default async function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const dict = await getDictionary();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6">
        <Brand />
        <Preferences lang={locale} dict={dict} />
      </header>
      <main id="main" className="flex flex-1 flex-col items-center px-4 pt-10 pb-12 sm:justify-center sm:pt-6">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
