import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import useAuthStore from '../../../store/authStore';
import FormField from '../../../components/FormField';
import PasswordField from '../../../components/PasswordField';
import Button from '../../../components/Button';
import Alert from '../../../components/Alert';

const registerSchema = z.object({
  firstName: z.string().min(2, 'At least 2 characters'),
  lastName: z.string().min(2, 'At least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Need one uppercase')
    .regex(/[a-z]/, 'Need one lowercase')
    .regex(/\d/, 'Need one number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export default function RegisterPage() {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { register: registerUser } = useAuthStore();
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data) => {
    setError('');
    setIsLoading(true);
    try {
      await registerUser({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-[85vh] flex items-center justify-center px-4 py-12"
      style={{
        background:
          'radial-gradient(ellipse at top, #ffffff 0%, #ffffff 40%, #ffffff 100%)',
      }}
    >
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <p className="text-[11px] font-semibold tracking-[0.25em] text-[#1e88ff] uppercase mb-1">
            Join
          </p>
          <h1
            className="text-[36px] lg:text-[44px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            Create account
          </h1>
          <p className="text-[13px] text-[#0b5fd1] mt-1">Start shopping with BudsWiser</p>
        </div>

        <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-3xl p-8 shadow-lg">
          <Alert type="error" message={error} className="mb-5" />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                label="First name"
                placeholder="Name"
                register={register('firstName')}
                error={errors.firstName}
              />
              <FormField
                label="Last name"
                placeholder="Kumar"
                register={register('lastName')}
                error={errors.lastName}
              />
            </div>

            <FormField
              label="Email address"
              type="email"
              placeholder="you@example.com"
              register={register('email')}
              error={errors.email}
            />

            <PasswordField
              label="Password"
              placeholder="Min 8 chars, 1 upper, 1 lower, 1 number"
              register={register('password')}
              error={errors.password}
            />

            <PasswordField
              label="Confirm password"
              placeholder="Repeat your password"
              register={register('confirmPassword')}
              error={errors.confirmPassword}
            />

            <Button type="submit" size="full" isLoading={isLoading}>
              Create account
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="flex-1 h-px bg-[#f7f8fa]" />
            <span className="text-[11px] text-[#6b7280] uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-[#f7f8fa]" />
          </div>

          <div className="text-center">
            <p className="text-[13px] text-[#6b7280]">
              Already have an account?{' '}
              <Link to="/login" className="text-[#1e88ff] hover:text-[#ff5a5a] font-semibold transition">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
