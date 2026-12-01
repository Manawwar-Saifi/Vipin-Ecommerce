import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getPageBySlugApi } from '../../../api/pageApi';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function StaticPage() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['page', slug],
    queryFn: () => getPageBySlugApi(slug).then((r) => r.data.data),
    enabled: !!slug,
  });

  useEffect(() => {
    if (data) setPage(data);
  }, [data]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <p className="text-[15px] text-[#6b7280] mb-4">Page not found</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[13px] font-semibold shadow hover:shadow-md transition"
        >
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#ffffff]">
      <section
        className="py-10"
        style={{ background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 40%, #ffffff 100%)' }}
      >
        <div className="max-w-[1000px] mx-auto px-4 lg:px-8 text-center">
          <h1
            className="text-[32px] lg:text-[42px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            {page.title}
          </h1>
        </div>
      </section>

      <div className="max-w-[1000px] mx-auto px-4 lg:px-8 py-8 lg:py-16">
        <div
          className="prose prose-gray max-w-none text-[14px] text-[#4b5563] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: page.content || '' }}
        />
        <div className="mt-10 pt-6 border-t border-[#e5e7eb] text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[13px] font-semibold shadow hover:shadow-md transition"
          >
            Back to home <span className="w-4 h-4">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
