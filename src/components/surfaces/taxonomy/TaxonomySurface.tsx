export function TaxonomySurface({
  rail,
  content,
}: {
  rail: React.ReactNode;
  content: React.ReactNode;
}) {
  return (
    <div className="space-y-8" data-surface-role="taxonomy-results">
      {rail}
      <div className="min-w-0">{content}</div>
    </div>
  );
}
