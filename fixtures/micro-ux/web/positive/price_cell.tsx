import type { CSSProperties } from "react";

const priceStyle: CSSProperties = { width: 80, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };

export function PriceCell({ total }: { total: string }) {
  return <span className="price" style={priceStyle}>{total}</span>;
}
