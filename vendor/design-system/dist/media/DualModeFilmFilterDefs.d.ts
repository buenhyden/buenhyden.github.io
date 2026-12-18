import React from 'react';

/**
 * `<DualModeFilmFilterDefs />` (`@buenhyden/design-system/media/DualModeFilmFilterDefs`)
 * Zero-size global SVG `<defs>` providing GPU-composited `<feColorMatrix>` + `<feComponentTransfer>`
 * tone harmonization filters for external linked photography & video poster facades:
 * - `#ds-film-day`: Warm Portra paper daylight calibration (softens harsh digital cyan/blue, lifts deep blacks slightly).
 * - `#ds-film-night`: Highlight-dampened calm slate midnight calibration (eliminates blinding white glare in dark mode).
 *
 * NOTE: Never applied to `#01`–`#38` Nano Banana 3 system assets (which preserve native Day/Night rendering).
 */
declare function DualModeFilmFilterDefs(): React.JSX.Element;

export { DualModeFilmFilterDefs };
