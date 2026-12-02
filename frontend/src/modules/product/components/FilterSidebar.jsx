import { HiX } from 'react-icons/hi';

// Defined at module level: a component created inside render would remount
// (and lose state) on every render.
function SectionTitle({ children }) {
  return (
    <h3 className="text-[11px] font-bold text-[#6b7280] uppercase tracking-[0.15em] mb-3">
      {children}
    </h3>
  );
}

export default function FilterSidebar({ categories = [], brands = [], filters, onChange, onClear }) {
  const updateFilter = (key, value) => {
    onChange({ ...filters, [key]: value, page: 1 });
  };

  const hasFilters = filters.category || filters.brand || filters.minPrice || filters.maxPrice;

  return (
    <aside className="space-y-7 bg-[#ffffff] rounded-2xl border border-[#e5e7eb] p-5">
      {/* Clear filters */}
      {hasFilters && (
        <button
          onClick={onClear}
          className="flex items-center gap-1 text-[12px] text-[#e01b23] font-semibold hover:text-[#0b5fd1] transition"
        >
          <HiX className="w-4 h-4" /> Clear all filters
        </button>
      )}

      {/* Categories */}
      <div>
        <SectionTitle>Categories</SectionTitle>
        <div className="space-y-0.5">
          <button
            onClick={() => updateFilter('category', '')}
            className={`block text-[13px] w-full text-left px-3 py-2 rounded-lg transition ${
              !filters.category
                ? 'bg-[#ffffff] text-[#1e88ff] font-semibold'
                : 'text-[#5b6270] hover:bg-[#f2f4f8]'
            }`}
          >
            All Categories
          </button>
          {categories.filter((c) => c && c._id).map((cat) => (
            <div key={cat._id}>
              <button
                onClick={() => updateFilter('category', cat._id)}
                className={`block text-[13px] w-full text-left px-3 py-2 rounded-lg transition ${
                  filters.category === cat._id
                    ? 'bg-[#ffffff] text-[#1e88ff] font-semibold'
                    : 'text-[#5b6270] hover:bg-[#f2f4f8]'
                }`}
              >
                {cat.name}
              </button>
              {cat.children?.filter((c) => c && c._id).map((child) => (
                <button
                  key={child._id}
                  onClick={() => updateFilter('category', child._id)}
                  className={`block text-[12px] w-full text-left pl-7 pr-3 py-1.5 rounded-lg transition ${
                    filters.category === child._id
                      ? 'text-[#1e88ff] font-semibold'
                      : 'text-[#6b7280] hover:text-[#0a0a0f]'
                  }`}
                >
                  {child.name}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Brands */}
      {brands.length > 0 && (
        <div>
          <SectionTitle>Brands</SectionTitle>
          <div className="space-y-0.5">
            <button
              onClick={() => updateFilter('brand', '')}
              className={`block text-[13px] w-full text-left px-3 py-2 rounded-lg transition ${
                !filters.brand
                  ? 'bg-[#ffffff] text-[#1e88ff] font-semibold'
                  : 'text-[#5b6270] hover:bg-[#f2f4f8]'
              }`}
            >
              All Brands
            </button>
            {brands.filter((b) => b && b._id).map((b) => (
              <button
                key={b._id}
                onClick={() => updateFilter('brand', b._id)}
                className={`block text-[13px] w-full text-left px-3 py-2 rounded-lg transition ${
                  filters.brand === b._id
                    ? 'bg-[#ffffff] text-[#1e88ff] font-semibold'
                    : 'text-[#5b6270] hover:bg-[#f2f4f8]'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div>
        <SectionTitle>Price Range</SectionTitle>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.minPrice || ''}
            onChange={(e) => updateFilter('minPrice', e.target.value)}
            className="w-full px-3 py-2.5 text-[13px] border border-[#e5e7eb] rounded-lg focus:border-[#1e88ff] focus:ring-2 focus:ring-[#1e88ff]/10 focus:outline-none"
          />
          <span className="text-[#5f6673]">—</span>
          <input
            type="number"
            placeholder="Max"
            value={filters.maxPrice || ''}
            onChange={(e) => updateFilter('maxPrice', e.target.value)}
            className="w-full px-3 py-2.5 text-[13px] border border-[#e5e7eb] rounded-lg focus:border-[#1e88ff] focus:ring-2 focus:ring-[#1e88ff]/10 focus:outline-none"
          />
        </div>
      </div>

      {/* Sort */}
      <div>
        <SectionTitle>Sort By</SectionTitle>
        <select
          value={filters.sort || '-createdAt'}
          onChange={(e) => updateFilter('sort', e.target.value)}
          className="w-full px-3 py-2.5 text-[13px] border border-[#e5e7eb] rounded-lg focus:border-[#1e88ff] focus:ring-2 focus:ring-[#1e88ff]/10 focus:outline-none bg-[#ffffff]"
        >
          <option value="-createdAt">Newest First</option>
          <option value="salePrice">Price: Low to High</option>
          <option value="-salePrice">Price: High to Low</option>
          <option value="-ratings.average">Highest Rated</option>
          <option value="-soldCount">Best Selling</option>
        </select>
      </div>
    </aside>
  );
}
