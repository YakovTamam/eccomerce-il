import { Suspense } from "react";
import type { Metadata } from "next";
import { UnsubscribeForm } from "@/components/storefront/unsubscribe-form";
import { currentStore } from "@/lib/storefront/tenant";

export const metadata: Metadata = {
  title: "הסרה מרשימת התפוצה",
  robots: { index: false },
};

type SP = Promise<{ t?: string }>;

async function Content({ searchParams }: { searchParams: SP }) {
  const store = await currentStore();
  const { t } = await searchParams;
  return <UnsubscribeForm token={t ?? ""} storeName={store.name} />;
}

export default function Page({ searchParams }: { searchParams: SP }) {
  return (
    <section className="mx-auto flex max-w-xl flex-col gap-4 py-8">
      <h1 className="text-3xl font-bold">הסרה מרשימת התפוצה</h1>
      <Suspense fallback={<p>טוען...</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
