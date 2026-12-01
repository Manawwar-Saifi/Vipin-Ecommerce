/**
 * Reusable form field with label, input, and error message.
 * Works with react-hook-form's register().
 */

export default function FormField({
  label,
  type = 'text',
  placeholder,
  error,
  register,
  className = '',
  ...props
}) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-[12px] font-semibold text-[#4b5563] mb-1.5 tracking-wide">
          {label}
        </label>
      )}
      <input
        type={type}
        placeholder={placeholder}
        className={`w-full px-4 py-3 border rounded-xl text-[13px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1e88ff]/20 ${
          error
            ? 'border-[#e01b23] bg-[#5c2026]'
            : 'border-[#e5e7eb] bg-[#ffffff] hover:border-[#d1d5db] focus:border-[#1e88ff]'
        }`}
        {...register}
        {...props}
      />
      {error && (
        <p className="mt-1 text-[11px] text-[#e01b23] font-medium">{error.message}</p>
      )}
    </div>
  );
}
