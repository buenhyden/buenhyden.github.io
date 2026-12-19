import React from 'react';

interface MediaLightboxModalProps {
    open: boolean;
    onClose: () => void;
    title?: string;
    caption?: string;
    metaLabel?: string;
    closeLabel?: string;
    children: React.ReactNode;
}
/**
 * `<MediaLightboxModal />` (`@buenhyden/design-system/media/MediaLightboxModal`)
 * Native Top-Layer `<dialog className="ds-native-modal" closedby="any">` fullscreen
 * lightbox viewer for high-resolution photography and adaptive vector diagrams.
 * Preserves native focus return, Escape/backdrop light-dismiss, and zero body scroll-lock mutation.
 */
declare function MediaLightboxModal({ open, onClose, title, caption, metaLabel, closeLabel, children, }: MediaLightboxModalProps): React.JSX.Element;

export { MediaLightboxModal, type MediaLightboxModalProps, MediaLightboxModal as default };
