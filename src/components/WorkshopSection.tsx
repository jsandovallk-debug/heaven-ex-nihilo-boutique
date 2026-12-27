import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";

export function WorkshopSection() {
  const { workshop } = useSettings().site;
  return (
    <section className="store-section mx-auto max-w-6xl border-t border-border px-5 py-16 sm:px-8 sm:py-24">
      {workshop.eyebrow && (
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          {workshop.eyebrow}
        </p>
      )}
      <div className="mt-5 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="whitespace-pre-line text-5xl leading-none sm:text-7xl">
            {workshop.title}
          </h2>
          {workshop.text && (
            <p className="mt-6 max-w-md whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {workshop.text}
            </p>
          )}
          <Link
            to="/taller"
            className="mt-7 inline-flex items-center gap-5 rounded-full bg-primary px-6 py-4 text-sm font-semibold text-primary-foreground"
          >
            {workshop.buttonLabel} <ArrowUpRight className="size-4" />
          </Link>
        </div>
        {workshop.steps.length > 0 && (
          <ol className="divide-y rounded-3xl border px-7">
            {workshop.steps.map((text, i) => (
              <li key={i} className="flex items-center gap-6 py-7">
                <span className="text-3xl text-muted-foreground">0{i + 1}</span>
                <span className="text-sm font-semibold">{text}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
