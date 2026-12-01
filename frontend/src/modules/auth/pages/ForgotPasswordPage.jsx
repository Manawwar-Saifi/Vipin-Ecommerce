import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { HiArrowLeft, HiMail } from 'react-icons/hi';
import { forgotPasswordApi } from '../../../api/authApi';
import FormField from '../../../components/FormField';
import Button from '../../../components/Button';
import Alert from '../../../components/Alert';

const schema = z.object({
  email: z.string().email('Invalid email'),
});

export default function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      await forgotPasswordApi(data.email);
      setSent(true);
    } catch {
      setSent(true);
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
        <div className="text-center mb-8">
          <div
            className="inline-flex w-14 h-14 rounded-full items-center justify-center mb-3 shadow-sm"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
            }}
          >
            <HiMail className="w-6 h-6 text-[#1e88ff]" />
          </div>
          <h1
            className="text-[32px] lg:text-[40px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            Reset password
          </h1>
          <p className="text-[13px] text-[#0b5fd1] mt-1">
            We'll send you a link to reset it
          </p>
        </div>

        <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-3xl p-8 shadow-lg">
          {sent ? (
            <div className="text-center space-y-4">
              <Alert
                type="success"
                message="If an account exists with that email, a reset link has been sent."
              />
              <p className="text-[13px] text-[#6b7280]">
                Check your email inbox and spam folder.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 text-[13px] text-[#1e88ff] hover:text-[#ff5a5a] font-semibold transition"
              >
                <HiArrowLeft /> Back to login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                label="Email address"
                type="email"
                placeholder="you@example.com"
                register={register('email')}
                error={errors.email}
              />
              <Button type="submit" size="full" isLoading={isLoading}>
                Send reset link
              </Button>
              <div className="text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 text-[12px] text-[#6b7280] hover:text-[#1e88ff] transition"
                >
                  <HiArrowLeft /> Back to login
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
