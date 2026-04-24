import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { Masthead } from "@/components/masthead";
import { Meta } from "@/components/primitives";
import { SignInForm } from "./sign-in-form";

export default async function SignInPage({
  params,
  searchParams,
}: PageProps<"/[locale]/sign-in">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const session = await auth();
  if (session?.user) {
    const next = (await searchParams).next;
    const redirectTo =
      (typeof next === "string" && next.startsWith("/") ? next : null) ??
      (session.user.role === "admin" ? "/admin" : `/${locale}`);
    redirect(redirectTo);
  }

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[420px] flex-1 px-6 py-16">
        <header className="mb-8">
          <h1 className="font-[family-name:var(--font-display)] text-3xl italic font-medium text-ink">
            {locale === "mn" ? "Нэвтрэх" : "Sign in"}
          </h1>
          <p className="mt-2 font-[family-name:var(--font-display)] text-base text-ink-soft">
            {locale === "mn"
              ? "Нийтлэл, админ хэсэгт нэвтрэх."
              : "Access editorial and admin areas."}
          </p>
        </header>

        <SignInForm locale={locale} />

        <div className="mt-8 flex items-center justify-between text-sm">
          <Link
            href={`/${locale}/forgot-password`}
            className="text-ink-muted transition-colors hover:text-brass-deep"
          >
            {locale === "mn" ? "Нууц үг мартсан?" : "Forgot password?"}
          </Link>
          <Meta>Geology.mn</Meta>
        </div>
      </main>
    </>
  );
}
