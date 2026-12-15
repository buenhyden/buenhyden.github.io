"use client";

import React, { createContext, useContext, useState } from "react";

interface MobileMenuContextInfo {
  isNavOpen: boolean;
  isTocOpen: boolean;
  toggleNav: () => void;
  toggleToc: () => void;
  closeAll: () => void;
}

const MobileMenuContext = createContext<MobileMenuContextInfo>({
  isNavOpen: false,
  isTocOpen: false,
  toggleNav: () => {},
  toggleToc: () => {},
  closeAll: () => {},
});

export function MobileMenuProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isTocOpen, setIsTocOpen] = useState(false);

  const toggleNav = () => {
    setIsNavOpen((prev) => !prev);
    setIsTocOpen(false); // Close the other
  };

  const toggleToc = () => {
    setIsTocOpen((prev) => !prev);
    setIsNavOpen(false); // Close the other
  };

  const closeAll = () => {
    setIsNavOpen(false);
    setIsTocOpen(false);
  };

  return (
    <MobileMenuContext.Provider
      value={{ isNavOpen, isTocOpen, toggleNav, toggleToc, closeAll }}
    >
      {children}
    </MobileMenuContext.Provider>
  );
}

export function useMobileMenu() {
  return useContext(MobileMenuContext);
}
