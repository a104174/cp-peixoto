import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { BackofficeSetupNotice } from "@/components/backoffice/setup-notice";
import { BrandMark } from "@/components/backoffice/brand-mark";
import { PageTitle } from "@/components/backoffice/page-title";
import { LoginForm } from "@/components/backoffice/login-form";
import { getCurrentUser } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import { withPerf } from "@/lib/backoffice/perf";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Entrar",
  robots: {
    index: false,
    follow: false,
  },
};

function safeNext(value: string | undefined): string {
  return value?.startsWith("/backoffice/") &&
    !value.startsWith("//") &&
    value !== "/backoffice/login"
    ? value
    : "/backoffice";
}

export default async function BackofficeLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  if (!hasSupabaseConfig()) {
    return <BackofficeSetupNotice />;
  }

  const user = await withPerf("login.page", async (perf) => {
    const user = await getCurrentUser();
    perf.mark("auth", { authenticated: Boolean(user) });
    return user;
  });
  if (user) {
    redirect("/backoffice");
  }

  const params = await searchParams;
  const nextPath = safeNext(params.next);

  return (
    <main className="bo-login-page">
      <section className="bo-login-card">
        <div className="bo-login-brand">
          <BrandMark />
          <PageTitle detail="Backoffice" title="CP Peixoto" />
        </div>
        <LoginForm
          nextPath={nextPath}
          notice={params.reason === "session-expired" ? "A sua sessão expirou. Inicie sessão novamente." : undefined}
        />
      </section>
    </main>
  );
}
