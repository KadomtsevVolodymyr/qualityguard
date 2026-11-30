import { useEffect, useRef, useState } from "react";
import { listProducts, type Product } from "../api/client";
import { ProductCard } from "../components/ProductCard";
import { SearchFilters, type Filters } from "../components/SearchFilters";

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({ query: "", category: "", sort: "name" });
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listProducts({ page, ...filters })
      .then((next) => setProducts((current) => (page === 1 ? next : [...current, ...next])))
      .catch(() => undefined);
  }, [page, filters]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) setPage((current) => current + 1);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <main>
      <SearchFilters
        value={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
      />
      <div className="grid">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
      <div ref={sentinel} />
    </main>
  );
}
