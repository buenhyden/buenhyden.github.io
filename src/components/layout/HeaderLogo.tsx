"use client";

import Link from "next/link";
import Image from "next/image";
import type { SiteConfig } from "@/lib/config/site-config";

export function HeaderLogo({
  toLocalizedPath,
  label,
}: {
  toLocalizedPath: (path: string) => string;
  label?: SiteConfig["params"]["label"];
}) {
  const text = label?.text ?? "buenhyden";
  const icon = label?.icon || undefined;
  if (icon) {
    const unsafeIcon = () =>
      new Error(
        "Invalid params.label.icon: expected a local root-relative asset path",
      );
    let decoded: string;
    try {
      decoded = decodeURIComponent(icon);
    } catch {
      throw unsafeIcon();
    }
    const hasControlCharacter = [...decoded].some((character) => {
      const code = character.charCodeAt(0);
      return code <= 31 || (code >= 127 && code <= 159);
    });
    if (
      !icon.startsWith("/") ||
      decoded.startsWith("//") ||
      /[\\\s]/u.test(icon) ||
      /[\\%?#]/.test(decoded) ||
      hasControlCharacter
    )
      throw unsafeIcon();
    const base = "https://site.invalid";
    const resolved = new URL(icon, base);
    if (
      resolved.origin !== base ||
      decoded !== decodeURIComponent(resolved.pathname) ||
      resolved.search ||
      resolved.hash
    )
      throw unsafeIcon();
  }
  const configuredIconHeight = label?.iconHeight;
  const iconHeight =
    typeof configuredIconHeight === "number" &&
    Number.isFinite(configuredIconHeight) &&
    configuredIconHeight > 0
      ? configuredIconHeight
      : 35;
  return (
    <Link
      href={toLocalizedPath("/")}
      prefetch={false}
      className="group flex min-h-11 min-w-0 items-center gap-3 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      aria-label={text}
    >
      {icon ? (
        <Image
          src={icon}
          alt=""
          width={iconHeight}
          height={iconHeight}
          unoptimized
          style={{ height: iconHeight, width: "auto" }}
          className="shrink-0"
        />
      ) : null}
      <span className="whitespace-nowrap font-display text-xl font-semibold tracking-normal md:text-[1.35rem]">
        {text === "HY_NOTEBOOK" ? (
          <>
            <span className="text-primary-strong transition-colors group-hover:text-primary">
              HY
            </span>
            <span className="text-foreground/72">_</span>
            <span className="text-foreground transition-colors group-hover:text-primary">
              NOTEBOOK
            </span>
          </>
        ) : (
          text
        )}
      </span>
    </Link>
  );
}
