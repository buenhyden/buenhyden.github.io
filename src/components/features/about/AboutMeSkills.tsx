import { AboutSectionHeader } from "@/components/features/about/AboutSectionHeader";
import type {
  AboutSkillCategory,
  AboutSkillItem,
  AboutSurfaceCopy,
} from "@/lib/content/about";

interface AboutMeSkillsProps {
  categories: AboutSkillCategory[];
  copy: AboutSurfaceCopy;
  title?: string;
  description?: string;
  isKo?: boolean;
}

export function AboutMeSkills({
  categories,
  copy,
  title,
  description,
}: AboutMeSkillsProps) {
  if (!categories || categories.length === 0) return null;

  return (
    <section id="skills" className="space-y-6" aria-labelledby="skills-heading">
      <div id="skills-heading">
        <AboutSectionHeader
          title={title || copy.skillsTitle}
          description={description}
        />
      </div>

      <div className="divide-y divide-border/75 border-y border-border/75">
        {categories.map((category, idx) => (
          <article
            key={`${category.name}-${idx}`}
            className="grid gap-4 py-6 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8"
          >
            <h3 className="font-display text-lg font-semibold text-foreground">
              {category.name}
            </h3>

            <ul className="divide-y divide-border/45">
              {category.items.map((item: AboutSkillItem, itemIdx) => (
                <SkillItemRow
                  key={`${category.name}-${item.name}-${itemIdx}`}
                  item={item}
                />
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

function SkillItemRow({ item }: { item: AboutSkillItem }) {
  return (
    <li className="grid min-h-11 gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,1.4fr)] sm:gap-6">
      <span className="font-medium text-foreground/88 [overflow-wrap:anywhere]">
        {item.name}
      </span>
      {item.description ? (
        <span className="text-sm leading-6 text-foreground/64">
          {item.description}
        </span>
      ) : null}
    </li>
  );
}
