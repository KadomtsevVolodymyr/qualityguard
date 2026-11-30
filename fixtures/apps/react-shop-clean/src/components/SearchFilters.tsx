export type Filters = { query: string; category: string; sort: "name" | "price-asc" | "price-desc" };

type SearchFiltersProps = { value: Filters; onChange: (next: Filters) => void };

export function SearchFilters({ value, onChange }: SearchFiltersProps) {
  function setSort(sort: Filters["sort"]) {
    localStorage.setItem("product-sort", sort);
    onChange({ ...value, sort });
  }

  return (
    <div className="filters">
      <input type="search" aria-label="Search products" placeholder="Search products" value={value.query} onChange={(event) => onChange({ ...value, query: event.target.value })} />
      <select aria-label="Category" value={value.category} onChange={(event) => onChange({ ...value, category: event.target.value })}>
        <option value="">All categories</option>
        <option value="shoes">Shoes</option>
        <option value="bags">Bags</option>
      </select>
      <select aria-label="Sort" value={value.sort} onChange={(event) => setSort(event.target.value as Filters["sort"])}>
        <option value="name">Name</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
      </select>
    </div>
  );
}
