import type { LegalDoc } from "@/lib/legal/templates";

/** Renders a legal document (accessibility / privacy / returns) as plain, accessible HTML. */
export function LegalDocument({ doc }: { doc: LegalDoc }) {
  return (
    <article className="flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">{doc.title}</h1>
        <p className="text-neutral-700">עודכן לאחרונה: {doc.updated}</p>
      </header>
      {doc.sections.map((s) => (
        <section key={s.heading} className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">{s.heading}</h2>
          {s.paragraphs.length > 1 ? (
            <ul className="flex list-disc flex-col gap-1 ps-6">
              {s.paragraphs.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          ) : (
            <p>{s.paragraphs[0]}</p>
          )}
        </section>
      ))}
    </article>
  );
}
