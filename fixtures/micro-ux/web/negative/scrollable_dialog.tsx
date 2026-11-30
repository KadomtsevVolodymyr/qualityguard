export function ScrollableTerms({ terms, onAccept }: { terms: string; onAccept: () => void }) {
  return (
    <div role="dialog" aria-modal="true" style={{ maxHeight: "80vh", overflowY: "auto" }}>
      <p>{terms}</p>
      <p>{terms}</p>
      <p>{terms}</p>
      <button type="button" onClick={onAccept}>Accept</button>
    </div>
  );
}
