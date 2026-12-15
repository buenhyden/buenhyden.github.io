/**
 * The one build-script definition of the exported site's HTML signature.
 *
 * The generator writes it into every document and into the build manifest; two
 * validators refuse an artifact that disagrees. Holding it as four separate
 * literals meant a rename could pass review while leaving the validators
 * checking the old value against newly-stamped HTML.
 *
 * `src/lib/runtime/build-identity.ts` carries the runtime copy. It cannot
 * import this module across the .ts/.mjs boundary, so
 * `tests/unit/scripts/generate-build-manifest.unit.test.ts` asserts the two match.
 */
export const HTML_SIGNATURE = "quiet-editorial-notebook:v1";
