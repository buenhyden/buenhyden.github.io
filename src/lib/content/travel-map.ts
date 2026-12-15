const TRAVEL_MAP_MARKER_PATTERN =
  /^>\s+\[!info\]\s+웹 빌드 시 지도 렌더링 영역\s*$/m;

export function splitTravelMarkdownAtMapMarker(markdown: string): {
  before: string;
  after: string;
  hasMarker: boolean;
} {
  const match = markdown.match(TRAVEL_MAP_MARKER_PATTERN);
  if (!match || match.index == null) {
    return {
      before: markdown,
      after: "",
      hasMarker: false,
    };
  }

  const markerStart = match.index;
  const markerEnd = markerStart + match[0].length;

  const before = markdown
    .slice(0, markerStart)
    .replace(/\n{3,}$/u, "\n\n")
    .trimEnd();
  const after = markdown
    .slice(markerEnd)
    .replace(/^\n{3,}/u, "\n\n")
    .trimStart();

  return {
    before,
    after,
    hasMarker: true,
  };
}
