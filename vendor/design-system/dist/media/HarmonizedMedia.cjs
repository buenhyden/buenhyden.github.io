"use client";
'use strict';

var react = require('react');
var lucideReact = require('lucide-react');
var jsxRuntime = require('react/jsx-runtime');

var DesignSystemThemeContext = react.createContext(null);
function useDesignSystemTheme() {
  const ctx = react.useContext(DesignSystemThemeContext);
  if (!ctx) {
    return {
      theme: "light",
      setTheme: () => {
      },
      toggleTheme: () => {
      },
      skin: "blog",
      setSkin: () => {
      }
    };
  }
  return ctx;
}
function buildEmbedIframeUrl(provider, videoId) {
  const cleanId = encodeURIComponent(videoId.trim());
  if (provider === "vimeo") {
    return `https://player.vimeo.com/video/${cleanId}?autoplay=1&dnt=1`;
  }
  return `https://www.youtube-nocookie.com/embed/${cleanId}?autoplay=1&rel=0`;
}
function getAutoFormatMeta(props) {
  switch (props.kind) {
    case "image":
      return (props.preset || "photo") === "diagram" ? "Diagram \xB7 Glare Calibrated" : "35mm Film Tone \xB7 AVIF/WebP";
    case "gif-video":
      return props.durationSec ? `Loop \xB7 MP4/WebM \xB7 ${props.durationSec}s` : "Loop \xB7 MP4/WebM";
    case "short-video":
      return `Clip \xB7 ${props.durationSec}s`;
    case "external-image":
      return props.sourceDomain ? `${props.sourceDomain} \xB7 Dual-Mode Filter` : "External Image \xB7 Dual-Mode Filter";
    case "external-video": {
      const providerName = props.provider === "youtube" ? "YouTube Nocookie" : "Vimeo DNT";
      return props.durationLabel ? `${providerName} \xB7 ${props.durationLabel}` : providerName;
    }
  }
}
function HarmonizedMedia(props) {
  const ctxTheme = useDesignSystemTheme().theme;
  const activeTheme = props.theme ?? ctxTheme;
  const isDark = activeTheme === "dark";
  const [showOriginal, setShowOriginal] = react.useState(false);
  const [imageFailed, setImageFailed] = react.useState(false);
  const [posterFailed, setPosterFailed] = react.useState(false);
  const [iframeActivated, setIframeActivated] = react.useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = react.useState(false);
  const gifVideoRef = react.useRef(null);
  react.useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const reduced = mql.matches;
      setPrefersReducedMotion(reduced);
      if (reduced && gifVideoRef.current) {
        gifVideoRef.current.pause();
      }
    };
    sync();
    mql.addEventListener?.("change", sync);
    return () => mql.removeEventListener?.("change", sync);
  }, []);
  const aspectRatio = props.aspectRatio || "16 / 10";
  const compareLabels = props.compareLabels || {
    filmTone: "Film Tone",
    originalTone: "Original"
  };
  const playLabel = props.playButtonLabel || "Play video";
  const runtimeFilmFilter = isDark ? "url(#ds-film-night)" : "url(#ds-film-day)";
  const renderFallbackSurface = (titleText, subText) => /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-canvas-subtle via-surface to-surface-elevated p-6 text-center", children: [
    /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Image, { className: "h-6 w-6 text-accent" }),
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-2.5 max-w-md break-keep font-serif text-sm font-semibold text-ink", children: titleText }),
    subText && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 font-mono text-[11px] text-ink-muted", children: subText })
  ] });
  const renderCompareButton = () => /* @__PURE__ */ jsxRuntime.jsx(
    "button",
    {
      type: "button",
      onClick: () => setShowOriginal((prev) => !prev),
      "aria-pressed": showOriginal,
      className: "pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/25 bg-black/72 px-3 py-1.5 font-mono text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/88 whitespace-nowrap shrink-0",
      children: showOriginal ? /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Eye, { className: "h-3.5 w-3.5 text-amber-200 shrink-0" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: compareLabels.originalTone })
      ] }) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Aperture, { className: "h-3.5 w-3.5 text-amber-200 shrink-0" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: compareLabels.filmTone })
      ] })
    }
  );
  const renderStageBody = () => {
    switch (props.kind) {
      case "image": {
        const preset = props.preset || "photo";
        const sizes = props.sizes || "(max-width: 768px) 94vw, (max-width: 1200px) 66vw, 780px";
        const canCompare = Boolean(props.allowCompare ?? preset === "photo") && (Boolean(props.originalSrc) || preset === "photo");
        if (imageFailed) {
          return renderFallbackSurface(props.alt, getAutoFormatMeta(props));
        }
        const usingOriginalFile = Boolean(showOriginal && props.originalSrc);
        const toneClasses = preset === "diagram" ? isDark ? "brightness-[0.90] contrast-[1.03]" : "" : showOriginal && !props.originalSrc ? "saturate-115 contrast-105" : isDark && !showOriginal ? "brightness-[0.93] contrast-[1.02]" : "";
        return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
          usingOriginalFile ? (
            // eslint-disable-next-line @next/next/no-img-element
            /* @__PURE__ */ jsxRuntime.jsx(
              "img",
              {
                src: props.originalSrc,
                alt: props.alt,
                loading: "lazy",
                decoding: "async",
                referrerPolicy: "no-referrer",
                onError: () => setImageFailed(true),
                className: "h-full w-full object-cover transition-opacity duration-200"
              }
            )
          ) : /* @__PURE__ */ jsxRuntime.jsxs("picture", { className: "block h-full w-full", children: [
            props.avifSrcSet ? /* @__PURE__ */ jsxRuntime.jsx(
              "source",
              {
                type: "image/avif",
                srcSet: props.avifSrcSet,
                sizes
              }
            ) : null,
            props.webpSrcSet ? /* @__PURE__ */ jsxRuntime.jsx(
              "source",
              {
                type: "image/webp",
                srcSet: props.webpSrcSet,
                sizes
              }
            ) : null,
            /* @__PURE__ */ jsxRuntime.jsx(
              "img",
              {
                src: props.src,
                alt: props.alt,
                loading: "lazy",
                decoding: "async",
                referrerPolicy: "no-referrer",
                onError: () => setImageFailed(true),
                className: `h-full w-full object-cover transition-opacity duration-200 ${toneClasses}`
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/8 dark:ring-white/10" }),
          canCompare && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute top-3 right-3 z-10", children: renderCompareButton() })
        ] });
      }
      case "gif-video": {
        return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "video",
            {
              ref: gifVideoRef,
              autoPlay: !prefersReducedMotion,
              controls: prefersReducedMotion,
              loop: true,
              muted: true,
              playsInline: true,
              preload: "metadata",
              poster: props.posterSrc,
              "aria-label": props.alt || props.caption || "Animated loop",
              className: `h-full w-full object-cover ${isDark ? "brightness-[0.93]" : ""}`,
              children: [
                props.webmSrc ? /* @__PURE__ */ jsxRuntime.jsx("source", { src: props.webmSrc, type: "video/webm" }) : null,
                /* @__PURE__ */ jsxRuntime.jsx("source", { src: props.mp4Src, type: "video/mp4" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/8 dark:ring-white/10" })
        ] });
      }
      case "short-video": {
        if (props.durationSec > 60) {
          const limitTitle = props.durationLimitMessage?.title ?? `Clip exceeds 60s static limit (${props.durationSec}s detected)`;
          const limitDesc = props.durationLimitMessage?.description ?? 'To keep static bundles lightweight, host videos longer than 60 seconds externally using kind="external-video" Lite Facade mode.';
          return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex h-full w-full flex-col items-center justify-center gap-2 bg-canvas-subtle p-6 text-center", children: [
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertCircle, { className: "h-6 w-6 text-accent" }),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-serif text-sm font-semibold text-ink", children: limitTitle }),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "max-w-md text-xs text-ink-secondary", children: limitDesc })
          ] });
        }
        return /* @__PURE__ */ jsxRuntime.jsxs(
          "video",
          {
            controls: true,
            playsInline: true,
            preload: "none",
            poster: props.posterSrc,
            className: `h-full w-full object-cover ${isDark ? "brightness-[0.94]" : ""}`,
            children: [
              props.webmSrc ? /* @__PURE__ */ jsxRuntime.jsx("source", { src: props.webmSrc, type: "video/webm" }) : null,
              /* @__PURE__ */ jsxRuntime.jsx("source", { src: props.mp4Src, type: "video/mp4" })
            ]
          }
        );
      }
      case "external-image": {
        const preset = props.preset || "photo";
        const canCompare = props.allowCompare ?? preset === "photo";
        if (imageFailed) {
          return renderFallbackSurface(
            props.alt,
            props.sourceDomain || "External Linked Image"
          );
        }
        const filterStyle = preset === "photo" && !showOriginal ? { filter: runtimeFilmFilter } : void 0;
        return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "img",
            {
              src: props.src,
              alt: props.alt,
              loading: "lazy",
              decoding: "async",
              referrerPolicy: "no-referrer",
              onError: () => setImageFailed(true),
              style: filterStyle,
              className: `h-full w-full object-cover transition-opacity duration-200 ${preset === "diagram" && isDark ? "brightness-[0.89] contrast-[1.03]" : ""}`
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/8 dark:ring-white/10" }),
          canCompare && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute top-3 right-3 z-10", children: renderCompareButton() })
        ] });
      }
      case "external-video": {
        const embedUrl = buildEmbedIframeUrl(props.provider, props.videoId);
        if (iframeActivated) {
          return /* @__PURE__ */ jsxRuntime.jsx(
            "iframe",
            {
              src: embedUrl,
              title: props.title,
              allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
              allowFullScreen: true,
              referrerPolicy: "strict-origin-when-cross-origin",
              className: "h-full w-full border-0 bg-black"
            }
          );
        }
        return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative h-full w-full", children: [
          props.posterSrc && !posterFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            /* @__PURE__ */ jsxRuntime.jsx(
              "img",
              {
                src: props.posterSrc,
                alt: props.title,
                loading: "lazy",
                decoding: "async",
                referrerPolicy: "no-referrer",
                onError: () => setPosterFailed(true),
                style: { filter: runtimeFilmFilter },
                className: "h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.015]"
              }
            )
          ) : /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-full w-full bg-gradient-to-br from-canvas-subtle via-surface-elevated to-accent-soft" }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "div",
            {
              "aria-hidden": "true",
              className: "pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/38 to-black/15"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/10 dark:ring-white/12" }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "absolute inset-0 z-10 flex flex-col items-center justify-center p-4", children: [
            /* @__PURE__ */ jsxRuntime.jsxs(
              "button",
              {
                type: "button",
                onClick: () => setIframeActivated(true),
                "aria-label": `${playLabel}: ${props.title}`,
                className: "inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-white/35 bg-black/72 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-xl transition-transform duration-150 hover:scale-[1.02] hover:bg-black/85 whitespace-nowrap shrink-0",
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Play, { className: "h-4 w-4 fill-current text-amber-200 shrink-0" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { children: playLabel })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-3 max-w-lg text-center font-serif text-sm font-medium text-white/95 drop-shadow-sm [text-wrap:balance]", children: props.title })
          ] })
        ] });
      }
    }
  };
  const blurBackdrop = "blurDataURL" in props && props.blurDataURL ? props.blurDataURL : null;
  const resolvedMeta = props.metaLabel || getAutoFormatMeta(props);
  return /* @__PURE__ */ jsxRuntime.jsxs("figure", { className: `w-full ${props.className || ""}`, children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        style: {
          aspectRatio,
          backgroundImage: blurBackdrop ? `url(${blurBackdrop})` : void 0,
          backgroundSize: blurBackdrop ? "cover" : void 0,
          backgroundPosition: blurBackdrop ? "center" : void 0
        },
        className: "group relative w-full overflow-hidden rounded-2xl border border-rim bg-canvas-subtle/60",
        children: renderStageBody()
      }
    ),
    (props.caption || resolvedMeta) && /* @__PURE__ */ jsxRuntime.jsxs("figcaption", { className: "mt-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1 text-xs text-ink-secondary", children: [
      props.caption && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "leading-relaxed", children: props.caption }),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-[11px] tabular-nums text-ink-muted", children: resolvedMeta })
    ] })
  ] });
}

exports.HarmonizedMedia = HarmonizedMedia;
//# sourceMappingURL=HarmonizedMedia.cjs.map
//# sourceMappingURL=HarmonizedMedia.cjs.map