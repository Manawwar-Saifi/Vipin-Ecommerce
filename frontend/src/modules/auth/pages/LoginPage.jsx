import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import useAuthStore from '../../../store/authStore';
import FormField from '../../../components/FormField';
import PasswordField from '../../../components/PasswordField';
import Button from '../../../components/Button';
import Alert from '../../../components/Alert';

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data) => {
    setError('');
    setIsLoading(true);
    try {
      await login(data.email, data.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-[85vh] flex items-center justify-center px-4 py-10"
      style={{
        background:
          'radial-gradient(ellipse at top, #ffffff 0%, #ffffff 40%, #ffffff 100%)',
      }}
    >
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <p className="text-[11px] font-semibold tracking-[0.25em] text-[#1e88ff] uppercase mb-1">
            BudsWiser
          </p>
          <h1
            className="text-[36px] lg:text-[44px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            Welcome back
          </h1>
          <p className="text-[13px] text-[#0b5fd1] mt-1">Sign in to your account</p>
        </div>

        {/* Form Card */}
        <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-3xl p-8 shadow-lg">
          <Alert type="error" message={error} className="mb-5" />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              label="Email address"
              type="email"
              placeholder="you@example.com"
              register={register('email')}
              error={errors.email}
            />

            <div>
              <PasswordField
                label="Password"
                placeholder="Enter your password"
                register={register('password')}
                error={errors.password}
              />
              <div className="mt-2 text-right">
                <Link to="/forgot-password" className="text-[12px] text-[#1e88ff] hover:text-[#ff5a5a] font-semibold transition">
                  Forgot password?
                </Link>
              </div>
            </div>

            <Button type="submit" size="full" isLoading={isLoading}>
              Sign in
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="flex-1 h-px bg-[#f7f8fa]" />
            <span className="text-[11px] text-[#6b7280] uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-[#f7f8fa]" />
          </div>

          <div className="text-center">
            <p className="text-[13px] text-[#6b7280]">
              Don't have an account?{' '}
              <Link to="/register" className="text-[#1e88ff] hover:text-[#ff5a5a] font-semibold transition">
                Create account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
