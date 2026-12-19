import React from 'react';
import { ThemeMode } from '../tokens.mjs';

type HarmonizedImagePreset = 'photo' | 'diagram';
type ExternalVideoProvider = 'youtube' | 'vimeo';
interface HarmonizedMediaBaseProps {
    /** CSS `aspect-ratio` value (e.g., `'16 / 10'`, `'16 / 9'`, `'4 / 3'`) reserving layout box for CLS = 0 */
    aspectRatio?: string;
    caption?: string;
    metaLabel?: string;
    theme?: ThemeMode;
    /** Localized label override for Film/Original compare button */
    compareLabels?: {
        filmTone: string;
        originalTone: string;
    };
    /** Localized label override for Lite Video play button */
    playButtonLabel?: string;
    /** Enable native `<dialog>` fullscreen lightbox expansion for images and vector diagrams */
    expandable?: boolean;
    /** Localized accessible label for lightbox expand trigger */
    expandLabel?: string;
    /** Localized accessible label for lightbox close button */
    closeLightboxLabel?: string;
    className?: string;
}
interface HarmonizedLocalImageProps extends HarmonizedMediaBaseProps {
    kind: 'image';
    preset?: HarmonizedImagePreset;
    src: string;
    /** Optional native dark-mode image source used automatically in Midnight theme */
    darkSrc?: string;
    /** Optional ungraded original source URL enabling interactive Film Tone / Original compare toggle */
    originalSrc?: string;
    webpSrcSet?: string;
    avifSrcSet?: string;
    darkWebpSrcSet?: string;
    darkAvifSrcSet?: string;
    /** Mark asset as natively calibrated for dark mode so dark glare dampening is omitted */
    nativeDarkAsset?: boolean;
    /** Prioritize LCP image decode (`loading="eager"`, `fetchPriority="high"`) */
    priority?: boolean;
    sizes?: string;
    blurDataURL?: string | null;
    alt: string;
    allowCompare?: boolean;
}
interface HarmonizedGifVideoProps extends HarmonizedMediaBaseProps {
    kind: 'gif-video';
    mp4Src: string;
    webmSrc?: string;
    posterSrc?: string;
    blurDataURL?: string | null;
    durationSec?: number;
    alt?: string;
}
interface HarmonizedShortVideoProps extends HarmonizedMediaBaseProps {
    kind: 'short-video';
    mp4Src: string;
    webmSrc?: string;
    posterSrc?: string;
    blurDataURL?: string | null;
    /** Must be <= 60s per static hosting media guard */
    durationSec: number;
    /** Optional localized copy when `durationSec > 60` */
    durationLimitMessage?: {
        title: string;
        description: string;
    };
}
interface HarmonizedExternalImageProps extends HarmonizedMediaBaseProps {
    kind: 'external-image';
    src: string;
    alt: string;
    preset?: HarmonizedImagePreset;
    sourceDomain?: string;
    allowCompare?: boolean;
}
interface HarmonizedExternalVideoProps extends HarmonizedMediaBaseProps {
    kind: 'external-video';
    provider: ExternalVideoProvider;
    videoId: string;
    title: string;
    posterSrc?: string;
    durationLabel?: string;
}
interface HarmonizedVectorDiagramProps extends HarmonizedMediaBaseProps {
    kind: 'vector-diagram';
    /** Accessible description for the vector diagram */
    alt: string;
    /** Inline token-driven SVG / React node rendered directly with zero film color-matrix distortion */
    svgNode?: React.ReactNode;
    /** Optional external or data-URI SVG image source */
    src?: string;
}
type HarmonizedMediaProps = HarmonizedLocalImageProps | HarmonizedGifVideoProps | HarmonizedShortVideoProps | HarmonizedExternalImageProps | HarmonizedExternalVideoProps | HarmonizedVectorDiagramProps;
/**
 * `<HarmonizedMedia />` (`@buenhyden/design-system/media/HarmonizedMedia`)
 * Zero-CLS (`CLS = 0`) unified media renderer harmonizing newly attached & external linked user media
 * with Warm Daylight (`#FAF8F5`) and Calm Midnight (`#0B0F17`) lighting physics:
 * - `image` (`photo` Portra film grading + compare toggle vs `diagram` crisp text + dark-mode glare dampening)
 * - `gif-video` (muted looping H.264 MP4 + VP9 WebM replacing heavy `.gif` files by 80–92%)
 * - `short-video` (`<= 60s` guard, `preload="none"`, film-graded poster)
 * - `external-image` (`referrerPolicy="no-referrer"`, runtime `#ds-film-day` / `#ds-film-night` filter + inner matte ring + fallback)
 * - `external-video` (Zero-iframe-on-load Lite Video Poster Facade for YouTube `youtube-nocookie.com` / Vimeo)
 */
declare function HarmonizedMedia(props: HarmonizedMediaProps): React.JSX.Element;

export { type ExternalVideoProvider, type HarmonizedExternalImageProps, type HarmonizedExternalVideoProps, type HarmonizedGifVideoProps, type HarmonizedImagePreset, type HarmonizedLocalImageProps, HarmonizedMedia, type HarmonizedMediaProps, type HarmonizedShortVideoProps, type HarmonizedVectorDiagramProps };
