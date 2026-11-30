export function ConfirmButton({ onConfirm }: { onConfirm: () => void }) {
  return (
    <button type="button" onClick={onConfirm} style={{ width: 96, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
      Confirm purchase
    </button>
  );
}
