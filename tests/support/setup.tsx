import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// happy-dom 21 replaces Node's Response with one that lacks bytes(), which the
// inlined Shiki WASM loader calls. Node 24 has it, so only the test environment
// needs this fallback.
if (typeof Response !== "undefined" && !("bytes" in Response.prototype)) {
  Object.defineProperty(Response.prototype, "bytes", {
    configurable: true,
    async value(this: Response) {
      return new Uint8Array(await this.arrayBuffer());
    },
  });
}

// Mock next/image
vi.mock("next/image", () => ({
  __esModule: true,
  default: ({
    fill,
    priority,
    fetchPriority,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean;
    priority?: boolean;
    fetchPriority?: string;
  }) => {
    return (
      <img
        alt={props.alt || ""}
        {...props}
        data-next-fill={fill ? "true" : undefined}
      />
    );
  },
}));

// Mock next/link
vi.mock("next/link", () => ({
  __esModule: true,
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  },
}));

// Mock lucide-react
vi.mock("lucide-react", async () => {
  const actual = await vi.importActual("lucide-react");
  return {
    ...actual,
    // 필요 시 특정 아이콘만 Mocking 하거나, 전체를 단순 SVG/Div로 대체 가능
    // 여기서는 실제 아이콘을 사용하되, 테스트 환경에서 렌더링 에러가 날 경우 대비
  };
});

// Mock framer-motion (동적인 애니메이션은 테스트에서 제외)
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
    span: ({ children, ...props }: React.HTMLAttributes<HTMLSpanElement>) => (
      <span {...props}>{children}</span>
    ),
    section: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
      <section {...props}>{children}</section>
    ),
    article: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
      <article {...props}>{children}</article>
    ),
    nav: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
      <nav {...props}>{children}</nav>
    ),
    button: ({
      children,
      ...props
    }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
      <button {...props}>{children}</button>
    ),
    a: ({
      children,
      ...props
    }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
      <a {...props}>{children}</a>
    ),
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  useScroll: () => ({ scrollYProgress: { onChange: vi.fn() } }),
  useSpring: (val: unknown) => val,
  useTransform: (val: unknown) => val,
}));
