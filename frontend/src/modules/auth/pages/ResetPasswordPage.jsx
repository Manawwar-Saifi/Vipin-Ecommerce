import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { HiLockClosed, HiCheck } from 'react-icons/hi';
import { resetPasswordApi } from '../../../api/authApi';
import PasswordField from '../../../components/PasswordField';
import Button from '../../../components/Button';
import Alert from '../../../components/Alert';

const schema = z.object({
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

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    setError('');
    setIsLoading(true);
    try {
      await resetPasswordApi(token, data.password);
      setSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed. Token may be expired.');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div
        className="min-h-[85vh] flex items-center justify-center px-4 py-10"
        style={{
          background:
            'radial-gradient(ellipse at top, #ffffff 0%, #ffffff 40%, #ffffff 100%)',
        }}
      >
        <div className="w-full max-w-md text-center">
          <div
            className="inline-flex w-16 h-16 rounded-full items-center justify-center mb-5 shadow-lg"
            style={{
              background: 'linear-gradient(135deg, #0b7a4e 0%, #0b7a4e 100%)',
            }}
          >
            <HiCheck className="w-9 h-9 text-white" />
          </div>
          <h1
            className="text-[32px] lg:text-[40px] text-[#1e88ff] mb-2"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            Password Reset!
          </h1>
          <p className="text-[14px] text-[#5b6270] mb-6">
            Your password has been reset successfully. Redirecting to login…
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[13px] font-semibold shadow hover:shadow-md transition"
          >
            Go to login now
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-[85vh] flex items-center justify-center px-4 py-10"
      style={{
        background:
          'radial-gradient(ellipse at top, #ffffff 0%, #ffffff 40%, #ffffff 100%)',
      }}
    >
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div
            className="inline-flex w-14 h-14 rounded-full items-center justify-center mb-3 shadow-sm"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
            }}
          >
            <HiLockClosed className="w-6 h-6 text-[#1e88ff]" />
          </div>
          <h1
            className="text-[32px] lg:text-[40px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            New password
          </h1>
          <p className="text-[13px] text-[#0b5fd1] mt-1">Choose a strong, secure password</p>
        </div>

        <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-3xl p-8 shadow-lg">
          <Alert type="error" message={error} className="mb-5" />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <PasswordField
              label="New password"
              placeholder="Min 8 chars, 1 upper, 1 lower, 1 number"
              register={register('password')}
              error={errors.password}
            />
            <PasswordField
              label="Confirm new password"
              placeholder="Repeat your password"
              register={register('confirmPassword')}
              error={errors.confirmPassword}
            />
            <Button type="submit" size="full" isLoading={isLoading}>
              Reset password
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
