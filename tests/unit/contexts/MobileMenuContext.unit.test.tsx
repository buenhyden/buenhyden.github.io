import { renderHook, act } from "@testing-library/react";
import {
  MobileMenuProvider,
  useMobileMenu,
} from "@/contexts/MobileMenuContext";
import { describe, it, expect } from "vitest";
import React from "react";

describe("MobileMenuContext", () => {
  it("should initialize with all menus closed", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <MobileMenuProvider>{children}</MobileMenuProvider>
    );
    const { result } = renderHook(() => useMobileMenu(), { wrapper });

    expect(result.current.isNavOpen).toBe(false);
    expect(result.current.isTocOpen).toBe(false);
  });

  it("should toggle nav menu and close toc menu", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <MobileMenuProvider>{children}</MobileMenuProvider>
    );
    const { result } = renderHook(() => useMobileMenu(), { wrapper });

    act(() => {
      result.current.toggleNav();
    });
    expect(result.current.isNavOpen).toBe(true);
    expect(result.current.isTocOpen).toBe(false);

    act(() => {
      result.current.toggleNav();
    });
    expect(result.current.isNavOpen).toBe(false);
  });

  it("should toggle toc menu and close nav menu", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <MobileMenuProvider>{children}</MobileMenuProvider>
    );
    const { result } = renderHook(() => useMobileMenu(), { wrapper });

    act(() => {
      result.current.toggleToc();
    });
    expect(result.current.isTocOpen).toBe(true);
    expect(result.current.isNavOpen).toBe(false);

    act(() => {
      result.current.toggleToc();
    });
    expect(result.current.isTocOpen).toBe(false);
  });

  it("should close all menus", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <MobileMenuProvider>{children}</MobileMenuProvider>
    );
    const { result } = renderHook(() => useMobileMenu(), { wrapper });

    act(() => {
      result.current.toggleNav();
    });
    expect(result.current.isNavOpen).toBe(true);

    act(() => {
      result.current.closeAll();
    });
    expect(result.current.isNavOpen).toBe(false);
    expect(result.current.isTocOpen).toBe(false);
  });
});
