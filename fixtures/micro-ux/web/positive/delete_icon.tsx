export function DeleteIcon({ onDelete }: { onDelete: () => void }) {
  return (
    <button type="button" onClick={onDelete}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 4h10l-1 10H4z" />
      </svg>
    </button>
  );
}
