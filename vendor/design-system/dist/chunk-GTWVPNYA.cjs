'use strict';

// design-system/utils/cn.ts
var FONT_SIZE_RE = /^(?:[a-z0-9-]+:)*text-(?:xs|sm|base|lg|xl|[2-9]xl|\[\d+(?:\.\d+)?(?:px|rem|em)\]|\[clamp\(.+\)\]|\[max\(.+\)\])$/;
function conflictGroupKey(token) {
  if (FONT_SIZE_RE.test(token)) {
    const colonIdx = token.lastIndexOf(":");
    const prefix = colonIdx >= 0 ? token.slice(0, colonIdx + 1) : "";
    return `${prefix}font-size`;
  }
  return null;
}
function collectTokens(input, out) {
  if (!input) return;
  if (typeof input === "string" || typeof input === "number") {
    const parts = String(input).trim().split(/\s+/);
    for (const part of parts) {
      if (part) out.push(part);
    }
    return;
  }
  if (Array.isArray(input)) {
    for (const item of input) {
      collectTokens(item, out);
    }
    return;
  }
  if (typeof input === "object") {
    for (const [key, enabled] of Object.entries(input)) {
      if (enabled) {
        collectTokens(key, out);
      }
    }
  }
}
function cn(...inputs) {
  const raw = [];
  for (const input of inputs) {
    collectTokens(input, raw);
  }
  const seenExact = /* @__PURE__ */ new Set();
  const seenGroups = /* @__PURE__ */ new Set();
  const deduped = [];
  for (let i = raw.length - 1; i >= 0; i -= 1) {
    const token = raw[i];
    if (seenExact.has(token)) continue;
    const group = conflictGroupKey(token);
    if (group) {
      if (seenGroups.has(group)) continue;
      seenGroups.add(group);
    }
    seenExact.add(token);
    deduped.push(token);
  }
  deduped.reverse();
  return deduped.join(" ");
}
var cn_default = cn;

exports.cn = cn;
exports.cn_default = cn_default;
//# sourceMappingURL=chunk-GTWVPNYA.cjs.map
