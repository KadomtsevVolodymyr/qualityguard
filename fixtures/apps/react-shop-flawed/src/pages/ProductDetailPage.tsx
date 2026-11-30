import DOMPurify from "dompurify";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getProduct, type Product } from "../api/client";
import { useCart } from "../cart/CartContext";
import { ReviewList } from "../components/ReviewList";

export function ProductDetailPage() {
  const { id = "" } = useParams();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    getProduct(id, controller.signal)
      .then(setProduct)
      .catch(() => setProduct(undefined));
    return () => controller.abort();
  }, [id]);

  return (
    <main>
      <h1>{product.name}</h1>
      <img src={product.imageUrl} className="hero" />
      <div className="description" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.descriptionHtml) }} />
      <p>{(product.priceCents / 100).toFixed(2)} USD</p>
      <button type="button" onClick={() => add({ id: product.id, name: product.name, priceCents: product.priceCents })}>
        Add to cart
      </button>
      <h2>Reviews</h2>
      <ReviewList reviews={product.reviews} />
    </main>
  );
}
