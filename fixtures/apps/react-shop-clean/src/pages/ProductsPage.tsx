import { useEffect, useRef, useState } from "react";
import { listProducts, type Product } from "../api/client";
import { ProductCard } from "../components/ProductCard";
import { SearchFilters, type Filters } from "../components/SearchFilters";

type Status = "loading" | "ready" | "error";

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [filters, setFilters] = useState<Filters>({ query: "", category: "", sort: "name" });
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    listProducts({ page, ...filters }, controller.signal)
      .then((next) => {
        setProducts((current) => (page === 1 ? next : [...current, ...next]));
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [page, filters, attempt]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || status !== "ready") return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) setPage((current) => current + 1);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [status]);

  return (
    <main>
      <SearchFilters
        value={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
      />
      {status === "loading" && products.length === 0 && <p role="status">Loading products...</p>}
      {status === "error" && (
        <div role="alert">
          <p>Products could not be loaded.</p>
          <button type="button" onClick={() => setAttempt((count) => count + 1)}>
            Try again
          </button>
        </div>
      )}
      {status === "ready" && products.length === 0 && <p>No products match your search.</p>}
      <div className="grid">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
      <div ref={sentinel} />
    </main>
  );
}
