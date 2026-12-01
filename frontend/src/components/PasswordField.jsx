import { useState } from 'react';
import { HiEye, HiEyeOff } from 'react-icons/hi';

/**
 * Password input with show/hide toggle.
 * Same API as FormField but always type="password" with eye toggle.
 */
export default function PasswordField({
  label,
  placeholder = 'Enter password',
  error,
  register,
  className = '',
  ...props
}) {
  const [show, setShow] = useState(false);

  return (
    <div className={className}>
      {label && (
        <label className="block text-[12px] font-semibold text-[#4b5563] mb-1.5 tracking-wide">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          className={`w-full px-4 py-3 pr-11 border rounded-xl text-[13px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1e88ff]/20 ${
            error
              ? 'border-[#e01b23] bg-[#5c2026]'
              : 'border-[#e5e7eb] bg-[#ffffff] hover:border-[#d1d5db] focus:border-[#1e88ff]'
          }`}
          {...register}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#1e88ff] transition-colors p-1"
          tabIndex={-1}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
        </button>
      </div>
      {error && (
        <p className="mt-1 text-[11px] text-[#e01b23] font-medium">{error.message}</p>
      )}
    </div>
  );
}
