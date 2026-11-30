import type { Product } from "../api/client";
import { useCart } from "../cart/CartContext";

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  return (
    <article className="product-card">
      <img src={product.imageUrl} alt={product.name} width={640} height={480} loading="lazy" />
      <h3>{product.name}</h3>
      <p className="muted">{(product.priceCents / 100).toFixed(2)} USD</p>
      <button type="button" onClick={() => add({ id: product.id, name: product.name, priceCents: product.priceCents })}>
        Add to cart
      </button>
    </article>
  );
}
