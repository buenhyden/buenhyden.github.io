import { AboutSectionHeader } from "@/components/features/about/AboutSectionHeader";
import type { AboutExperience, AboutSurfaceCopy } from "@/lib/content/about";

interface AboutMeExperiencesProps {
  experiences: AboutExperience[];
  copy: AboutSurfaceCopy;
  title?: string;
  description?: string;
}

/**
 * A career timeline: a continuous rule threads the entries top-to-bottom so the
 * flow of time is visible, a mono duration sits on the left, and every recorded
 * responsibility is shown in full — nothing is truncated to a single line.
 */
export function AboutMeExperiences({
  experiences,
  copy,
  title,
  description,
}: AboutMeExperiencesProps) {
  if (!experiences || experiences.length === 0) return null;

  return (
    <section
      id="experiences"
      className="space-y-6"
      aria-labelledby="experiences-heading"
    >
      <div id="experiences-heading">
        <AboutSectionHeader
          title={title || copy.experiencesTitle}
          description={description}
        />
      </div>

      <ol className="space-y-0">
        {experiences.map((exp, idx) => {
          const notes = (exp.responsibilities ?? []).filter(
            (item) => typeof item === "string" && item.trim().length > 0,
          );
          const isLast = idx === experiences.length - 1;
          return (
            <li
              key={`${exp.company}-${idx}`}
              className="grid gap-x-6 gap-y-1 sm:grid-cols-[minmax(6.5rem,9rem)_1fr]"
            >
              <p className="pt-4 font-mono text-xs tabular-nums leading-5 text-foreground/60 sm:pt-[1.05rem]">
                {exp.duration}
              </p>
              <div
                className={`relative border-l border-border/60 pl-6 ${
                  isLast ? "pb-1 pt-4" : "pb-8 pt-4"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[5.5px] top-[1.35rem] h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-background"
                />
                <p className="flex flex-wrap items-baseline gap-x-2.5">
                  <span className="font-display text-lg font-semibold leading-snug text-foreground">
                    {exp.designation}
                  </span>
                  <span className="text-sm text-foreground/62">
                    {exp.company}
                  </span>
                </p>
                {notes.length > 0 ? (
                  <ul className="mt-2 space-y-1.5">
                    {notes.map((note, noteIdx) => (
                      <li
                        key={noteIdx}
                        className="flex gap-2.5 break-keep text-pretty text-sm leading-6 text-foreground/68"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-foreground/35"
                        />
                        <span className="min-w-0">{note}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
