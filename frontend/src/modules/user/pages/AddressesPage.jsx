import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { HiPlus, HiPencil, HiTrash, HiStar, HiOutlineStar, HiLocationMarker } from 'react-icons/hi';
import {
  useAddresses, useAddAddress, useUpdateAddress, useDeleteAddress, useSetDefaultAddress,
} from '../../../hooks/useUser';
import FormField from '../../../components/FormField';
import Button from '../../../components/Button';

const addressSchema = z.object({
  fullName: z.string().min(2, 'Required'),
  phone: z.string().min(5, 'Required'),
  addressLine1: z.string().min(3, 'Required'),
  addressLine2: z.string().optional().default(''),
  city: z.string().min(2, 'Required'),
  state: z.string().min(2, 'Required'),
  postalCode: z.string().min(3, 'Required'),
  country: z.string().min(2, 'Required'),
  type: z.enum(['home', 'work', 'other']).optional().default('home'),
});

export default function AddressesPage() {
  const { data: addresses = [], isLoading } = useAddresses();
  const addAddress = useAddAddress();
  const updateAddress = useUpdateAddress();
  const deleteAddress = useDeleteAddress();
  const setDefault = useSetDefaultAddress();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: { country: 'India', type: 'home' },
  });

  const onSubmit = async (data) => {
    if (editingId) {
      await updateAddress.mutateAsync({ id: editingId, data });
      setEditingId(null);
    } else {
      await addAddress.mutateAsync(data);
    }
    setShowForm(false);
    reset({ country: 'India', type: 'home' });
  };

  const startEdit = (addr) => {
    setEditingId(addr._id);
    setShowForm(true);
    Object.entries(addr).forEach(([key, val]) => {
      if (key !== '_id' && key !== 'isDefault') setValue(key, val);
    });
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    reset({ country: 'India', type: 'home' });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
      </div>
    );
  }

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
            My Addresses
          </h1>
          <p className="text-[13px] text-[#0b5fd1] mt-1">
            {addresses.length} saved location{addresses.length !== 1 ? 's' : ''}
          </p>
        </div>
      </section>

      <div className="max-w-[1000px] mx-auto px-4 lg:px-8 py-8 lg:py-10">
        <div className="flex items-center justify-end mb-6">
          {!showForm && (
            <Button onClick={() => setShowForm(true)}>
              <HiPlus className="w-4 h-4 mr-1.5" /> Add Address
            </Button>
          )}
        </div>

        {/* Address Form */}
        {showForm && (
          <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-2xl p-6 lg:p-8 mb-6 shadow-sm">
            <h2
              className="text-[22px] text-[#0a0a0f] mb-5"
              style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontWeight: 600, fontStyle: 'italic' }}
            >
              {editingId ? 'Edit Address' : 'New Address'}
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Full Name" register={register('fullName')} error={errors.fullName} />
                <FormField label="Phone" type="tel" register={register('phone')} error={errors.phone} />
              </div>
              <FormField label="Address Line 1" register={register('addressLine1')} error={errors.addressLine1} />
              <FormField label="Address Line 2 (optional)" register={register('addressLine2')} error={errors.addressLine2} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField label="City" register={register('city')} error={errors.city} />
                <FormField label="State" register={register('state')} error={errors.state} />
                <FormField label="Postal Code" register={register('postalCode')} error={errors.postalCode} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Country" register={register('country')} error={errors.country} />
                <div>
                  <label className="block text-[12px] font-semibold text-[#4b5563] mb-1.5 tracking-wide">
                    Type
                  </label>
                  <select
                    {...register('type')}
                    className="w-full px-4 py-3 border border-[#e5e7eb] rounded-xl text-[13px] bg-[#ffffff] focus:outline-none focus:border-[#1e88ff] focus:ring-2 focus:ring-[#1e88ff]/10"
                  >
                    <option value="home">Home</option>
                    <option value="work">Work</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-3">
                <Button type="submit" isLoading={addAddress.isPending || updateAddress.isPending}>
                  {editingId ? 'Update' : 'Save'} Address
                </Button>
                <Button type="button" variant="ghost" onClick={cancelForm}>Cancel</Button>
              </div>
            </form>
          </div>
        )}

        {/* Address Cards */}
        {addresses.length === 0 && !showForm ? (
          <div className="text-center py-16 rounded-2xl bg-[#ffffff] border border-[#e5e7eb]">
            <div
              className="inline-flex w-16 h-16 rounded-full items-center justify-center mb-4"
              style={{
                background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
              }}
            >
              <HiLocationMarker className="w-7 h-7 text-[#1e88ff]" />
            </div>
            <p className="text-[14px] font-semibold text-[#1e88ff] mb-1">No addresses saved yet</p>
            <p className="text-[12px] text-[#0b5fd1]">Add one to speed up checkout</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr._id}
                className={`bg-[#ffffff] border rounded-2xl p-5 transition hover:shadow-sm ${
                  addr.isDefault ? 'border-[#1e88ff] ring-1 ring-[#d1d5db]' : 'border-[#e5e7eb] hover:border-[#d1d5db]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <h3 className="font-semibold text-[14px] text-[#0a0a0f]">{addr.fullName}</h3>
                      <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-[#ffffff] text-[#1e88ff] rounded-full">
                        {addr.type}
                      </span>
                      {addr.isDefault && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white rounded-full">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-[#5b6270] leading-relaxed">
                      {addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ''}<br />
                      {addr.city}, {addr.state} {addr.postalCode}<br />
                      {addr.country}
                    </p>
                    <p className="text-[12px] text-[#6b7280] mt-2">📞 {addr.phone}</p>
                  </div>

                  <div className="flex flex-col gap-1 shrink-0">
                    {!addr.isDefault ? (
                      <button
                        onClick={() => setDefault.mutate(addr._id)}
                        title="Set as default"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[#6b7280] hover:text-[#1e88ff] hover:bg-[#f2f4f8] transition"
                      >
                        <HiOutlineStar className="w-4 h-4" />
                      </button>
                    ) : (
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-[#1e88ff]">
                        <HiStar className="w-4 h-4" />
                      </div>
                    )}
                    <button
                      onClick={() => startEdit(addr)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[#6b7280] hover:text-[#1e88ff] hover:bg-[#f2f4f8] transition"
                      title="Edit"
                    >
                      <HiPencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => { if (confirm('Delete this address?')) deleteAddress.mutate(addr._id); }}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[#6b7280] hover:text-[#e01b23] hover:bg-[#f2f4f8] transition"
                      title="Delete"
                    >
                      <HiTrash className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
