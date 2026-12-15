import PostEngagement from "@/components/features/engagement/PostEngagement";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/posts/a/" }));

const config = { apiBase: "https://api.example.dev" };

function mockApi(counts: { views?: number; likes?: number } | "down") {
  return vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (input, init) => {
      if (counts === "down") throw new Error("down");
      const url = String(input);
      const field = url.includes("/api/views") ? "views" : "likes";
      const base = counts[field] ?? 0;
      const value = init?.method === "POST" ? base + 1 : base;
      return new Response(JSON.stringify({ [field]: value }), { status: 200 });
    });
}

beforeEach(() => {
  window.history.replaceState(null, "", "/posts/a/");
  window.sessionStorage.clear();
  window.localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("PostEngagement", () => {
  it("counts the first view in a session and shows the like count", async () => {
    const fetchSpy = mockApi({ views: 9, likes: 4 });
    render(<PostEngagement config={config} language="ko" />);

    expect(await screen.findByText("조회 10")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /좋아요/ })).toHaveTextContent(
      "4",
    );
    const viewCall = fetchSpy.mock.calls.find(([url]) =>
      String(url).includes("/api/views"),
    );
    expect(viewCall?.[1]?.method).toBe("POST");
    expect(String(viewCall?.[0])).toContain(encodeURIComponent("/posts/a"));
  });

  it("only reads the view count on a repeat visit", async () => {
    window.sessionStorage.setItem("engagement:viewed:/posts/a", "1");
    const fetchSpy = mockApi({ views: 9, likes: 0 });
    render(<PostEngagement config={config} language="en" />);

    expect(await screen.findByText("9 views")).toBeInTheDocument();
    const viewCall = fetchSpy.mock.calls.find(([url]) =>
      String(url).includes("/api/views"),
    );
    expect(viewCall?.[1]?.method).toBeUndefined();
  });

  it("likes once and remembers it", async () => {
    mockApi({ views: 1, likes: 2 });
    render(<PostEngagement config={config} language="en" />);

    const button = await screen.findByRole("button", { name: /Like/ });
    fireEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
    expect(button).toHaveTextContent("3");
    expect(window.localStorage.getItem("engagement:liked:/posts/a")).toBe("1");
  });

  it("keeps the page readable when browser storage is blocked", async () => {
    mockApi({ views: 1, likes: 0 });
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    render(<PostEngagement config={config} language="en" />);
    expect(await screen.findByText("2 views")).toBeInTheDocument();
  });

  it("counts the percent-encoded path of a Korean slug", async () => {
    window.history.replaceState(null, "", "/posts/%ED%95%9C/");
    const fetchSpy = mockApi({ views: 0, likes: 0 });
    render(<PostEngagement config={config} language="ko" />);
    await screen.findByText("조회 1");
    expect(String(fetchSpy.mock.calls[0][0])).toContain(
      encodeURIComponent("/posts/%ED%95%9C"),
    );
  });

  it("renders nothing when the API is unreachable", async () => {
    const fetchSpy = mockApi("down");
    const { container } = render(
      <PostEngagement config={config} language="ko" />,
    );
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(2));
    expect(container).toBeEmptyDOMElement();
  });
});
