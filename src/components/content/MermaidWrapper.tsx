"use client";

import dynamic from "next/dynamic";

const MermaidRenderer = dynamic(
  () =>
    import("@/components/MermaidRenderer").then((mod) => mod.MermaidRenderer),
  { ssr: false },
);

export default function MermaidWrapper() {
  return <MermaidRenderer />;
}
