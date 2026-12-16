function calendarDate(value) {
  if (value instanceof Date) {
    if (!Number.isFinite(value.getTime())) return null;
    value = value.toISOString().slice(0, 10);
  }
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : null;
}

export function validateReviewMetadata(data) {
  const findings = [];
  if (data.reviewed !== undefined && !calendarDate(data.reviewed)) {
    findings.push({ code: "invalid-review-date", key: "reviewed", message: "reviewed must be a valid YYYY-MM-DD date" });
  }
  if (data.corrections !== undefined) {
    if (!Array.isArray(data.corrections)) {
      findings.push({ code: "invalid-corrections", key: "corrections", message: "corrections must be a list" });
    } else {
      for (const item of data.corrections) {
        if (!item || typeof item !== "object" || Array.isArray(item) || !calendarDate(item.date) || typeof item.summary !== "string" || !item.summary.trim() || Object.keys(item).some(key => !["date", "summary"].includes(key))) {
          findings.push({ code: "invalid-correction", key: "corrections", message: "each correction must contain only a valid date and non-empty summary" });
        }
      }
    }
  }
  return findings;
}

// The caller supplies the actual previous body and metadata. This function never
// infers Git history, a review event or publication state.
export function reviewChangeWarnings({ body, meta, previous }) {
  if (!previous || body === previous.body) return [];
  const reviewed = calendarDate(meta.reviewed);
  if (reviewed && reviewed !== calendarDate(previous.meta.reviewed)) return [];
  const priorCorrections = new Set((previous.meta.corrections ?? []).map(item => JSON.stringify([calendarDate(item.date), item.summary])));
  if (validateReviewMetadata(meta).length === 0 && (meta.corrections ?? []).some(item => !priorCorrections.has(JSON.stringify([calendarDate(item.date), item.summary])))) return [];
  return [{ code: "body-change-without-review", severity: "warning", message: "changed body has no new reviewed date or correction entry" }];
}
