import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HiSearch, HiAdjustments, HiX } from 'react-icons/hi';
import { useProducts, useCategories, useBrands } from '../../../hooks/useProducts';
import ProductCard from '../components/ProductCard';
import FilterSidebar from '../components/FilterSidebar';
import Pagination from '../../../components/Pagination';

export default function ProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilters, setMobileFilters] = useState(false);

  const filters = {
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    brand: searchParams.get('brand') || '',
    tag: searchParams.get('tag') || '',
    featured: searchParams.get('featured') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sort: searchParams.get('sort') || '-createdAt',
    page: parseInt(searchParams.get('page')) || 1,
    limit: 12,
  };

  const [searchInput, setSearchInput] = useState(filters.search);

  const queryParams = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== '' && v !== 0)
  );

  const { data, isLoading } = useProducts(queryParams);
  const { data: categories = [] } = useCategories();
  const { data: brands = [] } = useBrands();

  const products = (data?.data || []).filter((p) => p && p._id);
  const pagination = data?.pagination || {};
  const activeCategory = categories.find((c) => c?._id === filters.category);

  const updateFilters = (newFilters) => {
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v && v !== '') params.set(k, v);
    });
    setSearchParams(params);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    updateFilters({ ...filters, search: searchInput, page: 1 });
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  return (
    <div className="bg-[#ffffff]">
      {/* ── Hero strip ─────────────────────────────────── */}
      <section
        className="py-10 lg:py-14"
        style={{
          background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 40%, #ffffff 100%)',
        }}
      >
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8 text-center">
          <p className="text-[11px] font-semibold tracking-[0.25em] text-[#1e88ff] uppercase mb-1">
            Shop
          </p>
          <h1
            className="text-[32px] lg:text-[48px] font-semibold text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic' }}
          >
            {activeCategory?.name || (filters.search ? `Results for "${filters.search}"` : 'All Products')}
          </h1>
          <p className="text-[13px] text-[#0b5fd1] mt-2">
            {pagination.total !== undefined
              ? `${pagination.total} product${pagination.total !== 1 ? 's' : ''} ready to ship`
              : 'Loading...'}
          </p>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="mt-6 max-w-xl mx-auto">
            <div className="relative">
              <HiSearch className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6b7280]" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder='Search "Earbuds", "Headphones"...'
                className="w-full pl-12 pr-32 py-3.5 bg-[#ffffff] border border-[#e5e7eb] rounded-full text-[13px] focus:border-[#1e88ff] focus:ring-2 focus:ring-[#1e88ff]/10 focus:outline-none shadow-sm"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-5 py-2 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[12px] font-semibold shadow-sm hover:shadow-md transition"
              >
                Search
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* ── Body ───────────────────────────────────────── */}
      <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-8 lg:py-10">
        <div className="flex gap-8">
          {/* Desktop sidebar */}
          <div className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-32">
              <FilterSidebar
                categories={categories}
                brands={brands}
                filters={filters}
                onChange={updateFilters}
                onClear={clearFilters}
              />
            </div>
          </div>

          {/* Product grid */}
          <div className="flex-1 min-w-0">
            {/* Mobile filter button */}
            <div className="lg:hidden flex items-center justify-between mb-4">
              <button
                onClick={() => setMobileFilters(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#ffffff] border border-[#e5e7eb] rounded-full text-[13px] font-semibold text-[#1e88ff]"
              >
                <HiAdjustments className="w-4 h-4" /> Filters
              </button>
              <select
                value={filters.sort || '-createdAt'}
                onChange={(e) => updateFilters({ ...filters, sort: e.target.value })}
                className="px-3 py-2 text-[12px] border border-[#e5e7eb] rounded-full bg-[#ffffff] text-[#1e88ff] font-medium"
              >
                <option value="-createdAt">Newest</option>
                <option value="salePrice">Price ↑</option>
                <option value="-salePrice">Price ↓</option>
                <option value="-ratings.average">Top Rated</option>
                <option value="-soldCount">Best Selling</option>
              </select>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-square bg-[#ffffff] rounded-2xl mb-3" />
                    <div className="h-4 bg-[#ffffff] rounded w-1/3 mb-2" />
                    <div className="h-3 bg-[#ffffff] rounded w-3/4" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20 rounded-2xl bg-[#ffffff] border border-[#e5e7eb]">
                <div className="inline-flex w-16 h-16 rounded-full bg-[#ffffff] items-center justify-center mb-4 shadow-sm">
                  <HiSearch className="w-7 h-7 text-[#1e88ff]" />
                </div>
                <p className="text-[15px] font-semibold text-[#1e88ff] mb-1">No products found</p>
                <p className="text-[12px] text-[#0b5fd1] mb-5">Try adjusting your search or filters</p>
                <button
                  onClick={clearFilters}
                  className="px-5 py-2 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[12px] font-semibold shadow hover:shadow-md transition"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-5 lg:gap-6">
                  {products.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>

                <div className="mt-10">
                  <Pagination
                    page={pagination.page}
                    pages={pagination.pages}
                    total={pagination.total}
                    onPageChange={(p) => updateFilters({ ...filters, page: p })}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Mobile filter drawer ───────────────────────── */}
      {mobileFilters && (
        <>
          <div className="fixed inset-0 bg-black/40 z-[60]" onClick={() => setMobileFilters(false)} />
          <div className="fixed inset-y-0 left-0 w-80 bg-[#ffffff] z-[70] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
              <h3 className="text-[14px] font-semibold text-[#0a0a0f]">Filters</h3>
              <button onClick={() => setMobileFilters(false)} className="p-1">
                <HiX className="w-5 h-5 text-[#6b7280]" />
              </button>
            </div>
            <div className="p-4">
              <FilterSidebar
                categories={categories}
                brands={brands}
                filters={filters}
                onChange={(f) => { updateFilters(f); setMobileFilters(false); }}
                onClear={() => { clearFilters(); setMobileFilters(false); }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
