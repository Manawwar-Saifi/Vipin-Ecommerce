/**
 * Displays price with sale badge and strikethrough.
 */

export default function PriceDisplay({ regularPrice, salePrice, size = 'md' }) {
  const hasDiscount = salePrice && salePrice < regularPrice;
  const discountPercent = hasDiscount
    ? Math.round(((regularPrice - salePrice) / regularPrice) * 100)
    : 0;

  const format = (price) => `₹${price?.toLocaleString('en-IN')}`;

  const sizes = {
    sm: { price: 'text-sm', old: 'text-xs', badge: 'text-[10px] px-1.5 py-0.5' },
    md: { price: 'text-lg', old: 'text-sm', badge: 'text-xs px-2 py-0.5' },
    lg: { price: 'text-2xl', old: 'text-base', badge: 'text-sm px-2.5 py-1' },
  };

  const s = sizes[size];

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className={`${s.price} font-bold text-[#0a0a0f]`}>
        {format(hasDiscount ? salePrice : regularPrice)}
      </span>
      {hasDiscount && (
        <>
          <span className={`${s.old} text-[#6b7280] line-through`}>
            {format(regularPrice)}
          </span>
          <span className={`${s.badge} font-semibold bg-green-100 text-green-700 rounded-full`}>
            {discountPercent}% OFF
          </span>
        </>
      )}
    </div>
  );
}
