import { cn } from "@/lib/utils";
import * as React from "react";

type SectionEyebrowProps<T extends React.ElementType = "p"> = {
  as?: T;
  className?: string;
  children: React.ReactNode;
} & Omit<React.ComponentPropsWithoutRef<T>, "as" | "children" | "className">;

export function SectionEyebrow<T extends React.ElementType = "p">({
  as,
  className,
  children,
  ...props
}: SectionEyebrowProps<T>) {
  const Component = as ?? "p";

  return (
    <Component className={cn("notebook-brand-kicker", className)} {...props}>
      {children}
    </Component>
  );
}
