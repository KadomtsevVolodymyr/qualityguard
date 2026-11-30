export function ErrorBanner({ message }: { message: string }) {
  return (
    <p className="error" style={{ height: 24, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
      {message}
    </p>
  );
}
