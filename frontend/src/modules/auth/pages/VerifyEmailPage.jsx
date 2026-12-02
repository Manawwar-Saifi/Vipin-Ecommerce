import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { verifyEmailApi } from '../../../api/authApi';
import useAuthStore from '../../../store/authStore';

/**
 * Landing page for the link in the verification email:
 *   /verify-email/:token  →  GET /auth/verify-email/:token
 */
export default function VerifyEmailPage() {
  const { token } = useParams();
  const { isAuthenticated, user, setUser } = useAuthStore();

  const { isLoading, isSuccess, error } = useQuery({
    queryKey: ['verify-email', token],
    queryFn: async () => {
      const res = await verifyEmailApi(token);
      // Reflect the new status if this user is logged in in this browser
      if (isAuthenticated && user) setUser({ ...user, isEmailVerified: true });
      return res.data;
    },
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
  });

  const message =
    error?.response?.data?.message || 'This verification link is invalid or has expired.';

  return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      {isLoading && (
        <>
          <div className="mx-auto mb-6 animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
          <p className="text-[14px] text-[#6b7280]">Verifying your email…</p>
        </>
      )}

      {isSuccess && (
        <>
          <h1 className="text-[28px] font-semibold text-[#1e88ff] mb-3">Email verified</h1>
          <p className="text-[14px] text-[#4b5563] mb-8">
            Thanks — your email address has been confirmed.
          </p>
          <Link
            to={isAuthenticated ? '/' : '/login'}
            className="inline-flex px-6 py-2.5 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[13px] font-semibold shadow hover:shadow-md transition"
          >
            {isAuthenticated ? 'Continue shopping' : 'Log in'}
          </Link>
        </>
      )}

      {error && (
        <>
          <h1 className="text-[28px] font-semibold text-[#e01b23] mb-3">Verification failed</h1>
          <p className="text-[14px] text-[#4b5563] mb-8">{message}</p>
          <Link
            to="/"
            className="inline-flex px-6 py-2.5 rounded-full border border-[#e5e7eb] text-[#1e88ff] text-[13px] font-semibold hover:bg-[#f2f4f8] transition"
          >
            Back to home
          </Link>
        </>
      )}
    </div>
  );
}
