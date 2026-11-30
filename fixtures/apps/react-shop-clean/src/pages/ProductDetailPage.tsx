import DOMPurify from "dompurify";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getProduct, type Product } from "../api/client";
import { useCart } from "../cart/CartContext";
import { ReviewList } from "../components/ReviewList";
import { NotFoundPage } from "./NotFoundPage";

export function ProductDetailPage() {
  const { id = "" } = useParams();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | undefined>(undefined);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setMissing(false);
    setProduct(undefined);
    getProduct(id, controller.signal)
      .then(setProduct)
      .catch(() => {
        if (!controller.signal.aborted) setMissing(true);
      });
    return () => controller.abort();
  }, [id]);

  if (missing) return <NotFoundPage />;
  if (!product) return <p role="status">Loading product...</p>;

  return (
    <main>
      <h1>{product.name}</h1>
      <img src={product.imageUrl} alt={product.name} width={800} height={600} className="hero" />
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
