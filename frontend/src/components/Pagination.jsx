import { HiChevronLeft, HiChevronRight } from 'react-icons/hi';

export default function Pagination({ page, pages, total, onPageChange }) {
  if (!pages || pages <= 1) return null;

  const pageNumbers = [];
  const maxVisible = 5;
  let start = Math.max(1, page - Math.floor(maxVisible / 2));
  let end = Math.min(pages, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);

  for (let i = start; i <= end; i++) pageNumbers.push(i);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#e5e7eb]">
      <p className="text-[12px] text-[#6b7280]">
        Showing page <span className="font-semibold text-[#0a0a0f]">{page}</span> of <span className="font-semibold text-[#0a0a0f]">{pages}</span> ({total} items)
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="w-9 h-9 flex items-center justify-center rounded-full border border-[#e5e7eb] text-[#1e88ff] hover:bg-[#f2f4f8] disabled:opacity-30 disabled:cursor-not-allowed transition"
          aria-label="Previous page"
        >
          <HiChevronLeft className="w-4 h-4" />
        </button>

        {start > 1 && (
          <>
            <button
              onClick={() => onPageChange(1)}
              className="w-9 h-9 text-[13px] rounded-full text-[#5b6270] hover:bg-[#f2f4f8] hover:text-[#1e88ff] transition"
            >
              1
            </button>
            {start > 2 && <span className="px-1 text-[#6b7280]">…</span>}
          </>
        )}

        {pageNumbers.map((n) => (
          <button
            key={n}
            onClick={() => onPageChange(n)}
            className={`w-9 h-9 text-[13px] rounded-full font-semibold transition ${
              n === page
                ? 'bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white shadow-sm'
                : 'text-[#5b6270] hover:bg-[#f2f4f8] hover:text-[#1e88ff]'
            }`}
          >
            {n}
          </button>
        ))}

        {end < pages && (
          <>
            {end < pages - 1 && <span className="px-1 text-[#6b7280]">…</span>}
            <button
              onClick={() => onPageChange(pages)}
              className="w-9 h-9 text-[13px] rounded-full text-[#5b6270] hover:bg-[#f2f4f8] hover:text-[#1e88ff] transition"
            >
              {pages}
            </button>
          </>
        )}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          className="w-9 h-9 flex items-center justify-center rounded-full border border-[#e5e7eb] text-[#1e88ff] hover:bg-[#f2f4f8] disabled:opacity-30 disabled:cursor-not-allowed transition"
          aria-label="Next page"
        >
          <HiChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
