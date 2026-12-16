"use client";

import type { EngagementConfig, LanguageCode } from "@/lib/config/site-config";
import { AboutSectionHeader } from "@/components/features/about/AboutSectionHeader";
import {
  type ContactVariant,
  INQUIRY_TOPICS,
  type InquiryTopic,
  sendContact,
} from "@/lib/client/engagement-api";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

const TURNSTILE_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Turnstile = {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
      theme?: "auto" | "light" | "dark";
      language?: string;
    },
  ): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let turnstileLoader: Promise<Turnstile | null> | null = null;

function loadTurnstile(): Promise<Turnstile | null> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  turnstileLoader ??= new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = TURNSTILE_SRC;
    script.async = true;
    script.onload = () => resolve(window.turnstile ?? null);
    script.onerror = () => {
      turnstileLoader = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });
  return turnstileLoader;
}

type Status =
  "idle" | "needs_check" | "sending" | "sent" | "rejected" | "unavailable";

const COPY = {
  ko: {
    title: "문의하기",
    intro:
      "글에 대한 의견이나 협업 제안을 남겨 주세요. 답장이 필요하면 이메일을 적어 주세요.",
    name: "이름 (선택)",
    email: "이메일 (선택)",
    message: "내용",
    submit: "보내기",
    sending: "보내는 중",
    sent: "보냈습니다. 감사합니다.",
    rejected: "내용을 확인하고 다시 보내 주세요. 내용은 5자 이상이어야 합니다.",
    unavailable: "지금은 보낼 수 없습니다. 잠시 뒤에 다시 시도해 주세요.",
    challenge: "보내기 전에 아래 확인을 마쳐 주세요.",
    generalNotice:
      "이름, 이메일, 내용은 문의를 읽고 답하는 데만 씁니다. 저장에는 Cloudflare, 메일 전달에는 Resend를 씁니다. Cloudflare에 저장한 문의는 365일 뒤 삭제합니다. Resend의 발송 기록은 30일 뒤 삭제됩니다. 운영자가 받은 알림 메일에는 사본이 더 오래 남을 수 있습니다. 이름과 이메일은 적지 않아도 됩니다.",
    inquiryTitle: "문의 양식",
    inquiryIntro:
      "일에 관한 문의를 남겨 주세요. 답장은 적어 주신 이메일로 보냅니다.",
    topic: "주제",
    topicPlaceholder: "주제를 고르세요",
    topics: {
      reconciliation: "데이터 대조·정산",
      evidence: "증빙·감사 기록",
      integration: "시스템 연동",
      other: "기타",
    } satisfies Record<InquiryTopic, string>,
    organization: "소속 (선택)",
    requiredEmail: "이메일",
    consent: "아래 개인정보 처리 안내를 읽고 동의합니다.",
    notice:
      "이름, 이메일, 소속, 내용은 문의에 답하는 데만 씁니다. 저장에는 Cloudflare, 메일 전달에는 Resend를 씁니다. Cloudflare에 저장한 문의는 365일 뒤 삭제합니다. Resend의 발송 기록은 30일 뒤 삭제됩니다. 운영자가 받은 알림 메일에는 사본이 더 오래 남을 수 있습니다. 동의하지 않아도 되며, 그때는 양식 대신 메일로 문의할 수 있습니다.",
    noticeLink: "개인정보 처리 안내 전문",
  },
  en: {
    title: "Contact",
    intro:
      "Leave a note about a post or a collaboration idea. Add an email if you would like a reply.",
    name: "Name (optional)",
    email: "Email (optional)",
    message: "Message",
    submit: "Send",
    sending: "Sending",
    sent: "Sent. Thank you.",
    rejected:
      "Please check your message and try again. It needs at least 5 characters.",
    unavailable: "This can't be sent right now. Please try again later.",
    challenge: "Please finish the check below before sending.",
    generalNotice:
      "Your name, email and message are used only to read and answer your note. Cloudflare stores them and Resend delivers the email. The stored message is deleted 365 days after it arrives. Resend's sending records are deleted after 30 days. The copy in the operator's alert email may remain longer. You may leave the name and email empty.",
    inquiryTitle: "Inquiry form",
    inquiryIntro:
      "Leave a note about work you have in mind. The reply goes to the email you give.",
    topic: "Topic",
    topicPlaceholder: "Choose a topic",
    topics: {
      reconciliation: "Data reconciliation",
      evidence: "Evidence and audit records",
      integration: "System integration",
      other: "Other",
    } satisfies Record<InquiryTopic, string>,
    organization: "Organization (optional)",
    requiredEmail: "Email",
    consent: "I have read the privacy notice below and agree.",
    notice:
      "Your name, email, organization and message are used only to answer you. Cloudflare stores them and Resend delivers the email. The stored message is deleted 365 days after it arrives. Resend's sending records are deleted after 30 days. The copy in the operator's alert email may remain longer. You may decline; you can then write by email instead.",
    noticeLink: "Full privacy notice",
  },
} as const;

/**
 * Contact form backed by api. It needs both the API and a Turnstile site
 * key; without either it renders nothing. Both variants show how the message
 * is stored and when it is deleted. The `inquiry` variant asks for a
 * topic, a reply email and consent to the privacy notice, and keeps its
 * button disabled until those, the message and the check are complete.
 */
export default function ContactForm({
  config,
  language,
  variant = "general",
  privacyHref,
}: {
  config: EngagementConfig;
  language: LanguageCode;
  variant?: ContactVariant;
  privacyHref?: string;
}) {
  const copy = COPY[language === "ko" ? "ko" : "en"];
  const inquiry = variant === "inquiry";
  const [complete, setComplete] = useState(false);
  const siteKey = config.turnstileSiteKey;
  const challengeRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<string | null>(null);
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [challengeReady, setChallengeReady] = useState(true);

  useEffect(() => {
    if (!siteKey) return;
    let active = true;
    loadTurnstile().then((turnstile) => {
      if (!active || !challengeRef.current) return;
      if (!turnstile) {
        setChallengeReady(false);
        return;
      }
      widgetRef.current = turnstile.render(challengeRef.current, {
        sitekey: siteKey,
        callback: setToken,
        "expired-callback": () => setToken(""),
        "error-callback": () => setToken(""),
        theme: "auto",
        language,
      });
    });
    return () => {
      active = false;
      if (widgetRef.current && window.turnstile) {
        window.turnstile.remove(widgetRef.current);
      }
      widgetRef.current = null;
    };
  }, [siteKey, language]);

  if (!siteKey || !challengeReady) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    if (!token) {
      setStatus("needs_check");
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("sending");
    const fields = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
      page: window.location.pathname,
      token,
    };
    const result = await sendContact(
      config.apiBase,
      inquiry
        ? {
            ...fields,
            variant: "inquiry",
            topic: String(data.get("topic")) as InquiryTopic,
            organization: String(data.get("organization") ?? ""),
            consent: data.get("consent") === "yes",
          }
        : fields,
    );
    setStatus(result);
    setToken("");
    if (widgetRef.current && window.turnstile) {
      window.turnstile.reset(widgetRef.current);
    }
    if (result === "sent") {
      form.reset();
      setComplete(false);
    }
  }

  const statusText =
    status === "sending"
      ? copy.sending
      : status === "sent"
        ? copy.sent
        : status === "needs_check"
          ? copy.challenge
          : status === "rejected"
            ? copy.rejected
            : status === "unavailable"
              ? copy.unavailable
              : "";
  const fieldClass =
    "focus-ring w-full border border-input bg-interactive px-3 py-2 text-interactive-foreground";

  return (
    <section
      id="contact"
      aria-label={inquiry ? copy.inquiryTitle : copy.title}
      className="space-y-6"
    >
      <AboutSectionHeader
        title={inquiry ? copy.inquiryTitle : copy.title}
        description={inquiry ? copy.inquiryIntro : copy.intro}
      />
      <form
        onSubmit={submit}
        onChange={(event) => setComplete(event.currentTarget.checkValidity())}
        className="grid max-w-3xl gap-4"
        noValidate
      >
        {inquiry ? (
          <label className="grid gap-1 text-sm">
            <span>{copy.topic}</span>
            <select
              name="topic"
              required
              defaultValue=""
              className={fieldClass}
            >
              <option value="" disabled>
                {copy.topicPlaceholder}
              </option>
              {INQUIRY_TOPICS.map((topic) => (
                <option key={topic} value={topic}>
                  {copy.topics[topic]}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="grid gap-1 text-sm">
          <span>{copy.name}</span>
          <input
            name="name"
            maxLength={100}
            autoComplete="name"
            className={fieldClass}
          />
        </label>
        {inquiry ? (
          <label className="grid gap-1 text-sm">
            <span>{copy.organization}</span>
            <input
              name="organization"
              maxLength={120}
              autoComplete="organization"
              className={fieldClass}
            />
          </label>
        ) : null}
        <label className="grid gap-1 text-sm">
          <span>{inquiry ? copy.requiredEmail : copy.email}</span>
          <input
            name="email"
            type="email"
            required={inquiry}
            maxLength={254}
            autoComplete="email"
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span>{copy.message}</span>
          <textarea
            name="message"
            required
            minLength={5}
            maxLength={5000}
            rows={6}
            className={fieldClass}
          />
        </label>
        {inquiry ? (
          <div className="grid gap-2 text-sm">
            <label className="flex items-start gap-2">
              <input
                name="consent"
                type="checkbox"
                value="yes"
                required
                aria-describedby="contact-privacy-notice"
                className="focus-ring mt-1"
              />
              <span>{copy.consent}</span>
            </label>
            <PrivacyNotice
              text={copy.notice}
              link={
                privacyHref ? (
                  <a
                    href={privacyHref}
                    className="text-primary hover:text-primary-strong focus-ring"
                  >
                    {copy.noticeLink}
                  </a>
                ) : null
              }
            />
          </div>
        ) : (
          <PrivacyNotice text={copy.generalNotice} link={null} />
        )}
        <div ref={challengeRef} />
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={status === "sending" || (inquiry && !(complete && token))}
            className="hit-area-standard focus-ring bg-primary px-5 py-2 text-primary-foreground disabled:opacity-60"
          >
            {copy.submit}
          </button>
          <p
            role="status"
            aria-live="polite"
            className="text-sm text-muted-foreground"
          >
            {statusText}
          </p>
        </div>
      </form>
    </section>
  );
}

function PrivacyNotice({ text, link }: { text: string; link: ReactNode }) {
  return (
    <p
      id="contact-privacy-notice"
      className="text-sm leading-7 text-muted-foreground"
    >
      {text} {link}
    </p>
  );
}
