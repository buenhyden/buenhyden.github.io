import ContactForm from "@/components/features/engagement/ContactForm";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = "https://api.example.dev";
let issueToken: ((token: string) => void) | undefined;

beforeEach(() => {
  issueToken = undefined;
  window.turnstile = {
    render: (_container, options) => {
      issueToken = options.callback;
      return "widget-1";
    },
    reset: vi.fn(),
    remove: vi.fn(),
  };
});
afterEach(() => {
  delete window.turnstile;
  vi.restoreAllMocks();
});

describe("ContactForm", () => {
  it("renders nothing without a Turnstile site key", () => {
    const { container } = render(
      <ContactForm config={{ apiBase: api }} language="ko" />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("asks for the check before sending", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(
      <ContactForm
        config={{ apiBase: api, turnstileSiteKey: "site-key" }}
        language="en"
      />,
    );
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "hello there" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Please finish the check below before sending.",
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends the message with the Turnstile token", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 201 }));
    render(
      <ContactForm
        config={{ apiBase: api, turnstileSiteKey: "site-key" }}
        language="ko"
      />,
    );
    await waitFor(() => expect(issueToken).toBeDefined());
    act(() => issueToken?.("token-1"));

    fireEvent.change(screen.getByLabelText("내용"), {
      target: { value: "좋은 글 감사합니다" },
    });
    fireEvent.click(screen.getByRole("button", { name: "보내기" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "보냈습니다. 감사합니다.",
      ),
    );
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${api}/api/contact`);
    expect(JSON.parse(String(init?.body))).toMatchObject({
      message: "좋은 글 감사합니다",
      token: "token-1",
    });
  });

  it.each([
    [
      "ko",
      "365일 뒤 삭제합니다",
      /Resend의 발송 기록은 30일 뒤.*알림 메일에는 사본이 더 오래 남을 수/,
    ],
    [
      "en",
      "deleted 365 days after",
      /sending records are deleted after 30 days.*alert email may remain longer/,
    ],
  ] as const)(
    "shows the privacy notice without asking for consent in %s",
    (language, text, copies) => {
      render(
        <ContactForm
          config={{ apiBase: api, turnstileSiteKey: "site-key" }}
          language={language}
        />,
      );
      const notice = screen.getByText(new RegExp(text));
      expect(notice).toHaveTextContent(/Cloudflare.*Resend/);
      expect(notice).toHaveTextContent(copies);
      expect(notice).not.toHaveTextContent(/소속|organization/);
      expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    },
  );

  describe("inquiry variant", () => {
    const config = { apiBase: api, turnstileSiteKey: "site-key" };

    it("asks for a topic, reply email and consent, and links the notice", () => {
      render(
        <ContactForm
          config={config}
          language="ko"
          variant="inquiry"
          privacyHref="/privacy/"
        />,
      );
      expect(
        screen.getByRole("region", { name: "문의 양식" }),
      ).toBeInTheDocument();
      const topic = screen.getByLabelText("주제");
      expect(topic).toBeRequired();
      expect(
        screen.getByRole("option", { name: "데이터 대조·정산" }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("이메일")).toBeRequired();
      expect(screen.getByLabelText("소속 (선택)")).not.toBeRequired();
      expect(
        screen.getByLabelText("아래 개인정보 처리 안내를 읽고 동의합니다."),
      ).toBeRequired();
      expect(
        screen.getByText(
          /Resend의 발송 기록은 30일 뒤.*알림 메일에는 사본이 더 오래 남을 수/,
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "개인정보 처리 안내 전문" }),
      ).toHaveAttribute("href", "/privacy/");
    });

    it("keeps sending off until every required field and the check are done", async () => {
      render(<ContactForm config={config} language="en" variant="inquiry" />);
      const send = screen.getByRole("button", { name: "Send" });
      expect(send).toBeDisabled();

      await waitFor(() => expect(issueToken).toBeDefined());
      act(() => issueToken?.("token-1"));
      fireEvent.change(screen.getByLabelText("Message"), {
        target: { value: "We need a reconciliation check." },
      });
      fireEvent.change(screen.getByLabelText("Email"), {
        target: { value: "ops@example.com" },
      });
      fireEvent.change(screen.getByLabelText("Topic"), {
        target: { value: "reconciliation" },
      });
      expect(send).toBeDisabled();

      fireEvent.click(
        screen.getByLabelText(
          "I have read the privacy notice below and agree.",
        ),
      );
      expect(send).toBeEnabled();
    });

    it("sends the inquiry fields with consent", async () => {
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(new Response("{}", { status: 201 }));
      render(<ContactForm config={config} language="en" variant="inquiry" />);
      await waitFor(() => expect(issueToken).toBeDefined());
      act(() => issueToken?.("token-1"));

      fireEvent.change(screen.getByLabelText("Topic"), {
        target: { value: "evidence" },
      });
      fireEvent.change(screen.getByLabelText("Organization (optional)"), {
        target: { value: "Example Co" },
      });
      fireEvent.change(screen.getByLabelText("Email"), {
        target: { value: "ops@example.com" },
      });
      fireEvent.change(screen.getByLabelText("Message"), {
        target: { value: "We keep audit records by hand." },
      });
      fireEvent.click(
        screen.getByLabelText(
          "I have read the privacy notice below and agree.",
        ),
      );
      fireEvent.click(screen.getByRole("button", { name: "Send" }));

      await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
      const [, init] = fetchSpy.mock.calls[0];
      expect(JSON.parse(String(init?.body))).toMatchObject({
        variant: "inquiry",
        topic: "evidence",
        organization: "Example Co",
        email: "ops@example.com",
        message: "We keep audit records by hand.",
        consent: true,
        token: "token-1",
      });
    });
  });
});
