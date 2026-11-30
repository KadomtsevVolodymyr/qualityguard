export function BookingCode({ code }: { code: string }) {
  return (
    <div>
      <code>{code}</code>
      <button type="button" onClick={() => navigator.clipboard.writeText(code)}>Copy code</button>
    </div>
  );
}
