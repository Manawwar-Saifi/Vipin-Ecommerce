import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { HiLockClosed, HiChevronLeft } from 'react-icons/hi';
import { changePasswordApi } from '../../../api/authApi';
import PasswordField from '../../../components/PasswordField';
import Button from '../../../components/Button';
import Alert from '../../../components/Alert';

const schema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Need one uppercase')
    .regex(/[a-z]/, 'Need one lowercase')
    .regex(/\d/, 'Need one number'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export default function ChangePasswordPage() {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    setError('');
    setSuccess('');
    setIsLoading(true);
    try {
      await changePasswordApi({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      setSuccess('Password changed successfully');
      reset();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-[#ffffff]">
      <section
        className="py-10"
        style={{ background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 40%, #ffffff 100%)' }}
      >
        <div className="max-w-2xl mx-auto px-4 lg:px-8 text-center">
          <div
            className="inline-flex w-14 h-14 rounded-full items-center justify-center mb-3 shadow-sm"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
            }}
          >
            <HiLockClosed className="w-6 h-6 text-[#1e88ff]" />
          </div>
          <h1
            className="text-[28px] lg:text-[36px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            Change Password
          </h1>
          <p className="text-[12px] text-[#0b5fd1] mt-1">
            Keep your account secure with a strong password.
          </p>
        </div>
      </section>

      <div className="max-w-xl mx-auto px-4 lg:px-8 py-8 lg:py-10">
        <Link
          to="/profile"
          className="inline-flex items-center gap-1 text-[12px] text-[#6b7280] hover:text-[#1e88ff] font-medium mb-5 transition"
        >
          <HiChevronLeft className="w-4 h-4" /> Back to profile
        </Link>

        <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-6 lg:p-8 shadow-sm">
          <Alert type="error" message={error} className="mb-5" />
          <Alert type="success" message={success} className="mb-5" />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <PasswordField
              label="Current password"
              placeholder="Enter your current password"
              register={register('currentPassword')}
              error={errors.currentPassword}
            />
            <PasswordField
              label="New password"
              placeholder="Min 8 chars, 1 upper, 1 lower, 1 number"
              register={register('newPassword')}
              error={errors.newPassword}
            />
            <PasswordField
              label="Confirm new password"
              placeholder="Repeat new password"
              register={register('confirmPassword')}
              error={errors.confirmPassword}
            />
            <Button type="submit" size="full" isLoading={isLoading}>
              Change Password
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
