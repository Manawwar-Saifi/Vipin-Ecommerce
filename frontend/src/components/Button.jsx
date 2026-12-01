/**
 * Reusable button with loading state and variants.
 * Themed for BudsWiser's black & white storefront with electric-blue accents.
 */

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  className = '',
  ...props
}) {
  const base = 'inline-flex items-center justify-center font-semibold rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed tracking-wide';

  const variants = {
    primary:
      'bg-[#0a0a0f] text-white hover:bg-[#1e88ff] focus:ring-[#1e88ff] transition-colors',
    secondary:
      'bg-white text-[#0a0a0f] border border-[#d1d5db] hover:border-[#1e88ff] hover:text-[#1e88ff] focus:ring-[#1e88ff]',
    soft:
      'bg-[#eaf3ff] text-[#0b5fd1] hover:bg-[#dcebff] focus:ring-[#1e88ff]',
    danger:
      'bg-[#e01b23] text-white hover:bg-[#b31414] focus:ring-[#e01b23]',
    ghost:
      'text-[#1e88ff] hover:bg-[#eaf3ff] focus:ring-[#4da3ff]',
    dark:
      'bg-[#1e88ff] text-white hover:bg-[#0b5fd1] focus:ring-[#1e88ff]',
  };

  const sizes = {
    sm: 'px-4 py-1.5 text-[12px]',
    md: 'px-6 py-2.5 text-[13px]',
    lg: 'px-8 py-3.5 text-[14px]',
    full: 'w-full px-6 py-3 text-[13px]',
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size]} ${className}`}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      )}
      {children}
    </button>
  );
}
