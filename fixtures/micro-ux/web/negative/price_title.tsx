import type { CSSProperties } from "react";

const priceStyle: CSSProperties = { width: 80, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };

export function PriceTitle({ fullPrice, shortPrice }: { fullPrice: string; shortPrice: string }) {
  return <span className="price" title={fullPrice} style={priceStyle}>{shortPrice}</span>;
}
