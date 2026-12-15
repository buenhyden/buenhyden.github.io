"use client";

import { useEffect } from "react";
import type { TocItem } from "./SidebarToc";

type Listener = (items: TocItem[]) => void;

let currentItems: TocItem[] = [];
const listeners = new Set<Listener>();

export const tocStore = {
  setItems: (items: TocItem[]) => {
    currentItems = items;
    listeners.forEach((listener) => listener(items));
  },
  subscribe: (listener: Listener) => {
    listeners.add(listener);
    listener(currentItems);
    return () => {
      listeners.delete(listener);
    };
  },
  clear: () => {
    currentItems = [];
    listeners.forEach((listener) => listener([]));
  },
};

export function TocHydrator({ items }: { items: TocItem[] }) {
  useEffect(() => {
    tocStore.setItems(items);
    return () => tocStore.clear();
  }, [items]);

  return null;
}
