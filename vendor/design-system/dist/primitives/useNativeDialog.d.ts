interface UseNativeDialogOptions {
    open: boolean;
    onClose: () => void;
    disabled?: boolean;
    onAfterShow?: () => void;
}
/**
 * Shared internal hook synchronizing a native HTML `<dialog className="ds-native-modal" closedby="any">`
 * with controlled `open` / `onClose` state, providing a progressive-enhancement pointer
 * bounding-box light-dismiss fallback for browsers without native `closedBy` support,
 * with zero `document.body.style.overflow` scroll-lock mutations.
 */
declare function useNativeDialog(dialogRef: React.RefObject<HTMLDialogElement | null>, { open, onClose, disabled, onAfterShow }: UseNativeDialogOptions): void;

export { type UseNativeDialogOptions, useNativeDialog };
