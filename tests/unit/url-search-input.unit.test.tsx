// @vitest-environment happy-dom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { UrlSearchInput } from "@/components/UrlSearchInput";
import { koDictionary } from "@/i18n/ko";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const field = () => screen.getByRole<HTMLInputElement>("searchbox");
const wait = () => act(() => vi.advanceTimersByTime(1000));

it("shows every key at once and changes the address once after a pause", () => {
  const onChange = vi.fn();
  render(<UrlSearchInput dict={koDictionary} value="" onChange={onChange} />);
  for (let length = 1; length <= 200; length++) {
    fireEvent.change(field(), { target: { value: "가".repeat(length) } });
    act(() => vi.advanceTimersByTime(33));
  }
  expect(field().value).toBe("가".repeat(200));
  expect(onChange).not.toHaveBeenCalled();
  wait();
  expect(onChange.mock.calls).toEqual([["가".repeat(200)]]);
});

it("follows an address that changes without the field, and drops the waiting text", () => {
  const onChange = vi.fn();
  const view = (value: string) => (
    <UrlSearchInput dict={koDictionary} value={value} onChange={onChange} />
  );
  const { rerender } = render(view("mcp"));
  fireEvent.change(field(), { target: { value: "mcpx" } });
  rerender(view(""));
  expect(field().value).toBe("");
  wait();
  expect(onChange).not.toHaveBeenCalled();
});
