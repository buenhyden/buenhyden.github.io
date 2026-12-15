-- 사업 문의(SPEC-0177): 문의 주제와 소속. 일반 문의는 두 열을 비워 둡니다.
ALTER TABLE contact_messages ADD COLUMN topic TEXT
  CHECK (topic IS NULL OR topic IN ('reconciliation', 'evidence', 'integration', 'other'));
ALTER TABLE contact_messages ADD COLUMN organization TEXT;
