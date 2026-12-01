import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  HiUser, HiPencil, HiCamera, HiMail, HiPhone, HiShoppingBag,
  HiLocationMarker, HiLockClosed, HiHeart,
} from 'react-icons/hi';
import useAuthStore from '../../../store/authStore';
import { useProfile, useUpdateProfile } from '../../../hooks/useUser';
import { updateAvatarApi } from '../../../api/userApi';
import FormField from '../../../components/FormField';
import Button from '../../../components/Button';
import toast from 'react-hot-toast';

const profileSchema = z.object({
  firstName: z.string().min(2, 'At least 2 characters'),
  lastName: z.string().min(2, 'At least 2 characters'),
  phone: z.string().optional(),
});

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const [isEditing, setIsEditing] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(profileSchema),
    values: profile ? {
      firstName: profile.firstName,
      lastName: profile.lastName,
      phone: profile.phone || '',
    } : undefined,
  });

  const onSubmit = async (data) => {
    try {
      const res = await updateProfile.mutateAsync(data);
      setUser(res.data.data);
      setIsEditing(false);
    } catch { /* handled by hook */ }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    try {
      const { data } = await updateAvatarApi(formData);
      setUser(data.data);
      toast.success('Avatar updated');
    } catch {
      toast.error('Failed to upload avatar');
    }
  };

  if (profileLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
      </div>
    );
  }

  const displayUser = profile || user;
  const initials = `${displayUser?.firstName?.[0] || ''}${displayUser?.lastName?.[0] || ''}`.toUpperCase();

  const accountLinks = [
    { icon: HiShoppingBag, label: 'My Orders', to: '/orders', desc: 'Track and manage your orders' },
    { icon: HiHeart, label: 'Wishlist', to: '/wishlist', desc: 'Your saved favourites' },
    { icon: HiLocationMarker, label: 'Addresses', to: '/addresses', desc: 'Saved delivery locations' },
    { icon: HiLockClosed, label: 'Change Password', to: '/change-password', desc: 'Update your password' },
  ];

  return (
    <div className="bg-[#ffffff]">
      {/* Hero strip */}
      <section
        className="py-10"
        style={{ background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 40%, #ffffff 100%)' }}
      >
        <div className="max-w-[1000px] mx-auto px-4 lg:px-8 text-center">
          <h1
            className="text-[32px] lg:text-[42px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            My Account
          </h1>
          <p className="text-[13px] text-[#0b5fd1] mt-1">
            Welcome back, {displayUser?.firstName}
          </p>
        </div>
      </section>

      <div className="max-w-[1000px] mx-auto px-4 lg:px-8 py-8 lg:py-10">
        {/* Profile card */}
        <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] shadow-sm overflow-hidden mb-6">
          {/* Avatar header */}
          <div
            className="px-8 py-6 flex items-center gap-5 border-b border-[#e5e7eb]"
            style={{
              background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 100%)',
            }}
          >
            <div className="relative">
              {displayUser?.avatar ? (
                <img
                  src={displayUser.avatar}
                  alt=""
                  className="w-24 h-24 rounded-full object-cover border-4 border-[#d1d5db] shadow-md"
                />
              ) : (
                <div
                  className="w-24 h-24 rounded-full flex items-center justify-center text-[28px] font-bold text-white shadow-md border-4 border-[#d1d5db]"
                  style={{
                    background: 'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)',
                  }}
                >
                  {initials || <HiUser className="w-10 h-10" />}
                </div>
              )}
              <label className="absolute bottom-0 right-0 bg-[#ffffff] border border-[#e5e7eb] rounded-full p-2 cursor-pointer hover:bg-[#f2f4f8] shadow-sm">
                <HiCamera className="w-4 h-4 text-[#1e88ff]" />
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
              </label>
            </div>
            <div className="flex-1 min-w-0">
              <h2
                className="text-[22px] text-[#0a0a0f] truncate"
                style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontWeight: 600 }}
              >
                {displayUser?.firstName} {displayUser?.lastName}
              </h2>
              <p className="text-[13px] text-[#5b6270] flex items-center gap-1.5 mt-0.5">
                <HiMail className="w-3.5 h-3.5" /> {displayUser?.email}
              </p>
              {displayUser?.phone && (
                <p className="text-[13px] text-[#5b6270] flex items-center gap-1.5 mt-0.5">
                  <HiPhone className="w-3.5 h-3.5" /> {displayUser.phone}
                </p>
              )}
              <span className="inline-flex items-center mt-2 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#ffffff] text-[#1e88ff] border border-[#d1d5db] rounded-full">
                {displayUser?.role}
              </span>
            </div>
          </div>

          {/* Profile details / edit form */}
          <div className="p-8">
            {!isEditing ? (
              <div>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#6b7280]">
                    Personal Information
                  </h3>
                  <Button variant="secondary" size="sm" onClick={() => setIsEditing(true)}>
                    <HiPencil className="w-3.5 h-3.5 mr-1.5" /> Edit
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <p className="text-[11px] font-semibold text-[#6b7280] uppercase tracking-wider mb-1">First name</p>
                    <p className="font-semibold text-[14px] text-[#0a0a0f]">{displayUser?.firstName}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#6b7280] uppercase tracking-wider mb-1">Last name</p>
                    <p className="font-semibold text-[14px] text-[#0a0a0f]">{displayUser?.lastName}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#6b7280] uppercase tracking-wider mb-1">Email</p>
                    <p className="font-semibold text-[14px] text-[#0a0a0f]">{displayUser?.email}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#6b7280] uppercase tracking-wider mb-1">Phone</p>
                    <p className="font-semibold text-[14px] text-[#0a0a0f]">{displayUser?.phone || <span className="text-[#6b7280] font-normal">Not set</span>}</p>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#6b7280] mb-4">
                  Edit Profile
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="First name" register={register('firstName')} error={errors.firstName} />
                  <FormField label="Last name" register={register('lastName')} error={errors.lastName} />
                </div>
                <FormField label="Phone" type="tel" register={register('phone')} error={errors.phone} />
                <div className="flex gap-3 pt-2">
                  <Button type="submit" isLoading={updateProfile.isPending}>
                    Save changes
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => { setIsEditing(false); reset(); }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {accountLinks.map(({ icon: Icon, label, to, desc }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-4 p-5 rounded-2xl border border-[#e5e7eb] bg-[#ffffff] hover:border-[#d1d5db] hover:shadow-sm group transition"
            >
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 group-hover:scale-105 transition"
                style={{
                  background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
                }}
              >
                <Icon className="w-5 h-5 text-[#1e88ff]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[14px] text-[#0a0a0f] group-hover:text-[#1e88ff] transition">
                  {label}
                </p>
                <p className="text-[11px] text-[#6b7280]">{desc}</p>
              </div>
              <span className="text-[#6b7280] group-hover:text-[#1e88ff] text-[20px] transition">›</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
