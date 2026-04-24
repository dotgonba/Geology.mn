import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { Masthead } from "@/components/masthead";
import { Meta } from "@/components/primitives";
import { db } from "@/db/client";
import { passwordResetTokens } from "@/db/schema";
import { ResetPasswordForm } from "./reset-form";

export default async function ResetPasswordPage({
  params,
}: PageProps<"/[locale]/reset-password/[token]">) {
  const { locale, token } = await params;
  if (!hasLocale(locale)) notFound();

  const rows = await db
    .select({ id: passwordResetTokens.id })
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.token, token),
        eq(passwordResetTokens.used, false),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  const valid = rows.length > 0;

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[420px] flex-1 px-6 py-16">
        <header className="mb-8">
          <h1 className="font-[family-name:var(--font-display)] text-3xl italic font-medium text-ink">
            {locale === "mn" ? "Шинэ нууц үг" : "Set a new password"}
          </h1>
        </header>

        {!valid ? (
          <div className="border-l-2 border-copper pl-3 text-sm text-copper">
            {locale === "mn"
              ? "Энэ холбоос хүчингүй эсвэл хугацаа нь дууссан."
              : "This link is invalid or has expired."}
            <div className="mt-3">
              <Link
                href={`/${locale}/forgot-password`}
                className="underline underline-offset-2 hover:text-ink"
              >
                {locale === "mn" ? "Шинэ холбоос хүсэх" : "Request a new link"}
              </Link>
            </div>
          </div>
        ) : (
          <ResetPasswordForm locale={locale} token={token} />
        )}

        <div className="mt-8 flex items-center justify-between text-sm">
          <Link
            href={`/${locale}/sign-in`}
            className="text-ink-muted transition-colors hover:text-brass-deep"
          >
            ← {locale === "mn" ? "Нэвтрэх" : "Sign in"}
          </Link>
          <Meta>Geology.mn</Meta>
        </div>
      </main>
    </>
  );
}
