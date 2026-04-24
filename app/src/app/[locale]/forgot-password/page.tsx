import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { Masthead } from "@/components/masthead";
import { Meta } from "@/components/primitives";
import { ForgotPasswordForm } from "./forgot-form";

export default async function ForgotPasswordPage({
  params,
}: PageProps<"/[locale]/forgot-password">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[420px] flex-1 px-6 py-16">
        <header className="mb-8">
          <h1 className="font-[family-name:var(--font-display)] text-3xl italic font-medium text-ink">
            {locale === "mn" ? "Нууц үг сэргээх" : "Reset password"}
          </h1>
          <p className="mt-2 font-[family-name:var(--font-display)] text-base text-ink-soft">
            {locale === "mn"
              ? "Имэйлээ оруулна уу. Сэргээх холбоос илгээнэ."
              : "Enter your email. We'll send a reset link if the account exists."}
          </p>
        </header>

        <ForgotPasswordForm locale={locale} />

        <div className="mt-8 flex items-center justify-between text-sm">
          <Link
            href={`/${locale}/sign-in`}
            className="text-ink-muted transition-colors hover:text-brass-deep"
          >
            ← {locale === "mn" ? "Нэвтрэх рүү буцах" : "Back to sign in"}
          </Link>
          <Meta>Geology.mn</Meta>
        </div>
      </main>
    </>
  );
}
