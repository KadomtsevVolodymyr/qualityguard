export function AmountInput({ onChange }: { onChange: (value: string) => void }) {
  return <input type="text" inputMode="decimal" style={{ fontSize: 16 }} onChange={(e) => onChange(e.target.value)} />;
}
