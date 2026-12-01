import { useState, useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { HiSearch, HiAdjustments, HiX, HiArrowRight } from 'react-icons/hi';
import { useProducts, useCategories, useBrands } from '../../../hooks/useProducts';
import ProductCard from '../components/ProductCard';
import FilterSidebar from '../components/FilterSidebar';
import Pagination from '../../../components/Pagination';

/**
 * Walk a category tree and return the node whose slug matches.
 * Categories from the API are nested via `children: []`.
 */
function findCategoryBySlug(tree, slug) {
  if (!Array.isArray(tree) || !slug) return null;
  for (const node of tree) {
    if (!node) continue;
    if (node.slug === slug) return node;
    const inChildren = findCategoryBySlug(node.children, slug);
    if (inChildren) return inChildren;
  }
  return null;
}

export default function CategoryPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilters, setMobileFilters] = useState(false);

  const { data: categoryTree = [], isLoading: catsLoading } = useCategories();
  const category = useMemo(() => findCategoryBySlug(categoryTree, slug), [categoryTree, slug]);

  const filters = {
    search: searchParams.get('search') || '',
    category: category?._id || '',
    brand: searchParams.get('brand') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sort: searchParams.get('sort') || '-createdAt',
    page: parseInt(searchParams.get('page')) || 1,
    limit: 12,
  };

  const queryParams = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== '' && v !== 0)
  );

  const { data, isLoading } = useProducts(queryParams, { enabled: !!category });
  const { data: brands = [] } = useBrands();

  const products = (data?.data || []).filter((p) => p && p._id);
  const pagination = data?.pagination || {};

  const updateFilters = (newFilters) => {
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      // Don't put category back in the URL — it lives in the path
      if (k === 'category') return;
      if (v && v !== '') params.set(k, v);
    });
    setSearchParams(params);
  };

  const clearFilters = () => setSearchParams({});

  // ── Loading category tree ─────────────────────────────────────
  if (catsLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
      </div>
    );
  }

  // ── Category not found ────────────────────────────────────────
  if (!category) {
    return (
      <div className="bg-[#ffffff]">
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <h1
            className="text-[32px] lg:text-[42px] text-[#1e88ff] leading-tight mb-3"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            Category not found
          </h1>
          <p className="text-[14px] text-[#6b7280] mb-8">
            The category "{slug}" doesn't exist or has been moved.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-white font-semibold text-[13px] shadow-sm hover:shadow-md transition"
            style={{ background: 'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)' }}
          >
            Browse all products <HiArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#ffffff]">
      {/* ── Category hero ──────────────────────────────────── */}
      <section
        className="py-12 lg:py-16 relative overflow-hidden"
        style={{
          background: 'radial-gradient(ellipse at top, #ffffff 0%, #ffffff 40%, #ffffff 100%)',
        }}
      >
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8 relative">
          <div className="flex flex-col md:flex-row items-center gap-8">
            {/* Optional category image */}
            {(category.image || category.icon) && (
              <div
                className="w-32 h-32 lg:w-44 lg:h-44 rounded-full flex items-center justify-center overflow-hidden shadow-[0_20px_60px_-20px_rgba(180,60,90,0.25)] shrink-0"
                style={{
                  background:
                    'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
                }}
              >
                <img
                  src={category.image || category.icon}
                  alt={category.name}
                  className="w-3/4 h-3/4 object-cover rounded-full"
                />
              </div>
            )}

            <div className="flex-1 text-center md:text-left">
              <p className="text-[11px] font-semibold tracking-[0.25em] text-[#1e88ff] uppercase mb-2">
                Category
              </p>
              <h1
                className="text-[40px] lg:text-[60px] text-[#1e88ff] leading-[0.95] mb-2"
                style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600, letterSpacing: '-0.01em' }}
              >
                {category.name}
              </h1>
              {category.description && (
                <p className="text-[14px] text-[#0b5fd1] max-w-xl">
                  {category.description}
                </p>
              )}
              <p className="text-[12px] text-[#0b5fd1] mt-2">
                {pagination.total !== undefined
                  ? `${pagination.total} product${pagination.total !== 1 ? 's' : ''} ready to ship`
                  : 'Loading...'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Body ───────────────────────────────────────────── */}
      <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-8 lg:py-10">
        <div className="flex gap-8">
          {/* Desktop sidebar */}
          <div className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-32">
              <FilterSidebar
                categories={[]}             /* hide category filter — locked to this category */
                brands={brands}
                filters={filters}
                onChange={updateFilters}
                onClear={clearFilters}
              />
            </div>
          </div>

          {/* Product grid */}
          <div className="flex-1 min-w-0">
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
                <p className="text-[15px] font-semibold text-[#1e88ff] mb-1">
                  No products in {category.name} yet
                </p>
                <p className="text-[12px] text-[#0b5fd1] mb-5">Check back soon, or browse all products.</p>
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[12px] font-semibold shadow hover:shadow-md transition"
                >
                  Browse all <HiArrowRight className="w-3.5 h-3.5" />
                </Link>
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

      {/* Mobile filter drawer */}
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
                categories={[]}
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
