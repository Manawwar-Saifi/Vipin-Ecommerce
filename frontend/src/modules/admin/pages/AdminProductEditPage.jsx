import { useState } from 'react';
import { useNavigate, useParams, Link as RouterLink } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Box, Paper, Typography, TextField, Button, IconButton,
  MenuItem, Select, FormControl, InputLabel, Switch, FormControlLabel,
  Chip, InputAdornment, CircularProgress,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  Image as ImageIcon,
  CloudUpload as UploadIcon,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';
import { uploadImageApi } from '../../../api/uploadApi';
import ConfirmDialog from '../../../components/ConfirmDialog';

const EMPTY = {
  name: '', slug: '', sku: '', description: '', shortDescription: '',
  sellingPrice: '', regularPrice: '', costPrice: '',
  category: '', tags: [],
  stock: 0, lowStockThreshold: 10, trackInventory: true,
  status: 'draft', type: 'simple', isFeatured: false,
  metaTitle: '', metaDescription: '',
  variants: [],
};

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const EMPTY_VARIANT = {
  imageUrl: '',
  name: '',
  sku: '',
  attrKey: '',
  attrValue: '',
  regularPrice: '',
  salePrice: '',
  stock: 0,
  isActive: true,
};

const SectionCard = ({ title, children, action }) => (
  <Paper sx={{ p: 2.5, mb: 2 }}>
    {title && (
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography sx={{ fontSize: '14px', fontWeight: 600 }}>{title}</Typography>
        {action}
      </Box>
    )}
    {children}
  </Paper>
);

const inputSx = {
  '& .MuiOutlinedInput-root': { fontSize: '13px', borderRadius: 1.5 },
  '& .MuiInputLabel-root': { fontSize: '13px' },
  '& .MuiFormHelperText-root': { fontSize: '11px' },
};

const inputSpaciousSx = {
  ...inputSx,
  '& .MuiOutlinedInput-input': { paddingTop: '14px', paddingBottom: '14px' },
};

export default function AdminProductEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isEdit = !!id;

  const [form, setForm] = useState(EMPTY);
  const [tagInput, setTagInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const { data: product, isLoading: loadingProduct } = useQuery({
    queryKey: ['admin', 'product', id],
    queryFn: () => adminApi.getProductByIdApi(id).then((r) => r.data.data),
    enabled: isEdit,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categoriesFlat'],
    queryFn: async () => {
      const r = await adminApi.getAllCategoriesApi({ limit: 100 });
      const raw = r?.data?.data;
      const arr = Array.isArray(raw) ? raw : (raw?.data || []);
      return arr.filter((c) => c && c._id);
    },
  });

  // Fill the form once per loaded product (state adjusted during render —
  // React's recommended alternative to setState inside an effect)
  const [loadedProductId, setLoadedProductId] = useState(null);
  if (product && product._id !== loadedProductId) {
    setLoadedProductId(product._id);
    {
      const hasSale = product.salePrice != null && product.salePrice < product.regularPrice;
      setSlugTouched(true);
      setForm({
        name: product.name || '',
        slug: product.slug || '',
        sku: product.sku || '',
        description: product.description || '',
        shortDescription: product.shortDescription || '',
        sellingPrice: hasSale ? product.salePrice : (product.regularPrice ?? ''),
        regularPrice: hasSale ? (product.regularPrice ?? '') : '',
        costPrice: product.costPrice ?? '',
        category: product.category?._id || product.category || '',
        tags: product.tags || [],
        stock: product.stock ?? 0,
        lowStockThreshold: product.lowStockThreshold ?? 10,
        trackInventory: product.trackInventory ?? true,
        status: product.status || 'draft',
        type: product.type || 'simple',
        isFeatured: product.isFeatured || false,
        metaTitle: product.metaTitle || '',
        metaDescription: product.metaDescription || '',
        variants: (product.variants || []).map((v) => ({
          _id: v._id,
          imageUrl: v.images?.[0]?.url || '',
          name: v.name || '',
          sku: v.sku || '',
          attrKey: v.attributes?.[0]?.key || '',
          attrValue: v.attributes?.[0]?.value || '',
          regularPrice: v.regularPrice ?? '',
          salePrice: v.salePrice ?? '',
          stock: v.stock ?? 0,
          isActive: v.isActive ?? true,
        })),
      });
    }
  }

  const updateMut = useMutation({
    mutationFn: ({ id: pid, data }) => adminApi.updateProductApi(pid, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      qc.invalidateQueries({ queryKey: ['admin', 'product', id] });
      toast.success('Product updated');
      navigate('/admin/products');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Update failed'),
  });

  const createMut = useMutation({
    mutationFn: adminApi.createProductApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      toast.success('Product created');
      navigate('/admin/products');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Create failed'),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deleteProductApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      toast.success('Product archived');
      navigate('/admin/products');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  });

  const update = (key, value) => setForm((f) => {
    const next = { ...f, [key]: value };
    if (key === 'name' && !slugTouched) next.slug = slugify(value);
    return next;
  });

  const updateSlug = (value) => {
    setSlugTouched(true);
    setForm((f) => ({ ...f, slug: value }));
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) setForm((f) => ({ ...f, tags: [...f.tags, t] }));
    setTagInput('');
  };
  const removeTag = (t) => setForm((f) => ({ ...f, tags: f.tags.filter((x) => x !== t) }));

  // ── Variants ─────────────────────────────────────────────────────
  const addVariant = () => setForm((f) => ({ ...f, variants: [...f.variants, { ...EMPTY_VARIANT }] }));
  const removeVariant = (i) => setForm((f) => ({ ...f, variants: f.variants.filter((_, idx) => idx !== i) }));
  const updateVariant = (i, key, value) => setForm((f) => ({
    ...f,
    variants: f.variants.map((v, idx) => (idx === i ? { ...v, [key]: value } : v)),
  }));

  const uploadVariantImage = async (i, file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file');
      return;
    }
    updateVariant(i, 'uploading', true);
    try {
      const { url } = await uploadImageApi(file, 'variants');
      setForm((f) => ({
        ...f,
        variants: f.variants.map((v, idx) =>
          idx === i ? { ...v, imageUrl: url, uploading: false } : v
        ),
      }));
      toast.success('Image uploaded');
    } catch (err) {
      updateVariant(i, 'uploading', false);
      toast.error(err?.response?.data?.message || 'Upload failed');
    }
  };

  const handleSave = () => {
    const isVariable = form.type === 'variable';
    const variantsPayload = isVariable
      ? form.variants
          .filter((v) => v.regularPrice !== '' && Number(v.regularPrice) >= 0)
          .map((v) => ({
            ...(v._id ? { _id: v._id } : {}),
            name: v.name || (v.attrValue ? v.attrValue : ''),
            sku: v.sku || '',
            attributes: v.attrKey && v.attrValue ? [{ key: v.attrKey, value: v.attrValue }] : [],
            regularPrice: Number(v.regularPrice) || 0,
            salePrice: v.salePrice === '' ? null : Number(v.salePrice),
            stock: Number(v.stock) || 0,
            isActive: v.isActive,
            images: v.imageUrl ? [{ url: v.imageUrl, alt: v.name || '', sortOrder: 0 }] : [],
          }))
      : [];

    const sellingNum = Number(form.sellingPrice) || 0;
    const mrpNum = form.regularPrice === '' ? 0 : Number(form.regularPrice);
    const hasMrp = mrpNum > sellingNum;

    const payload = {
      name: form.name,
      slug: form.slug || undefined,
      sku: form.sku,
      description: form.description,
      shortDescription: form.shortDescription,
      regularPrice: hasMrp ? mrpNum : sellingNum,
      salePrice: hasMrp ? sellingNum : null,
      costPrice: form.costPrice === '' ? null : Number(form.costPrice),
      category: form.category || undefined,
      tags: form.tags,
      stock: Number(form.stock) || 0,
      lowStockThreshold: Number(form.lowStockThreshold) || 10,
      trackInventory: form.trackInventory,
      status: form.status,
      type: form.type,
      isFeatured: form.isFeatured,
      metaTitle: form.metaTitle,
      metaDescription: form.metaDescription,
      hasVariants: isVariable && variantsPayload.length > 0,
      variants: variantsPayload,
    };
    if (isEdit) updateMut.mutate({ id, data: payload });
    else createMut.mutate(payload);
  };

  const isLoading = updateMut.isPending || createMut.isPending;
  const isValid = form.name?.length >= 2 && form.sellingPrice !== '' && Number(form.sellingPrice) >= 0;

  // Savings calculation for display
  const sellingNumDisplay = Number(form.sellingPrice) || 0;
  const mrpNumDisplay = form.regularPrice === '' ? 0 : Number(form.regularPrice);
  const showSavings = mrpNumDisplay > sellingNumDisplay && sellingNumDisplay > 0;
  const savingsAmount = showSavings ? mrpNumDisplay - sellingNumDisplay : 0;
  const savingsPercent = showSavings ? Math.round((savingsAmount / mrpNumDisplay) * 100) : 0;

  if (isEdit && loadingProduct) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={24} />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto' }}>
      {/* Breadcrumb + Header + Actions */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <IconButton size="small" component={RouterLink} to="/admin/products" sx={{ width: 28, height: 28 }}>
          <BackIcon sx={{ fontSize: 18 }} />
        </IconButton>
        <Typography sx={{ fontSize: '1.25rem', fontWeight: 600, flex: 1, minWidth: 0 }} noWrap>
          {isEdit ? (form.name || 'Edit product') : 'Add product'}
        </Typography>
        {isEdit && (
          <Chip
            label={form.status}
            size="small"
            sx={{
              fontSize: '11px',
              textTransform: 'capitalize',
              bgcolor: form.status === 'active' ? '#e7f8f0' : form.status === 'archived' ? '#fdeced' : '#f7f8fa',
              color: form.status === 'active' ? '#0b7a4e' : form.status === 'archived' ? '#c01821' : '#5b6270',
            }}
          />
        )}
        <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
          {isEdit && (
            <Button
              size="small"
              color="error"
              variant="outlined"
              startIcon={<DeleteIcon sx={{ fontSize: 16 }} />}
              onClick={() => setConfirmDelete(true)}
              sx={{ fontSize: '13px' }}
            >
              Delete
            </Button>
          )}
          <Button
            variant="outlined"
            size="small"
            component={RouterLink}
            to="/admin/products"
            sx={{ fontSize: '13px' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            size="small"
            onClick={handleSave}
            disabled={!isValid || isLoading}
            sx={{ fontSize: '13px' }}
          >
            {isLoading ? 'Saving...' : 'Save'}
          </Button>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 2.5, flexDirection: { xs: 'column', md: 'row' } }}>
        {/* Main column */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <SectionCard>
            <TextField
              fullWidth size="small" label="Title" placeholder="BudsWiser AuraPods Pro ANC TWS"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              sx={{ ...inputSx, mb: 2 }}
            />
            <TextField
              fullWidth size="small" label="Description" multiline rows={6}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              sx={inputSx}
            />
          </SectionCard>

          <SectionCard title="Pricing">
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 1.5 }}>
              <TextField
                size="small" label="Selling price" type="number" required
                value={form.sellingPrice}
                onChange={(e) => update('sellingPrice', e.target.value)}
                helperText="What the customer pays"
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><Typography sx={{ fontSize: '13px' }}>₹</Typography></InputAdornment> } }}
                sx={inputSx}
              />
              <TextField
                size="small" label="Regular price (MRP)" type="number"
                value={form.regularPrice}
                onChange={(e) => update('regularPrice', e.target.value)}
                helperText="Original price — shown struck-through"
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><Typography sx={{ fontSize: '13px' }}>₹</Typography></InputAdornment> } }}
                sx={inputSx}
              />
            </Box>

            {showSavings && (
              <Box
                sx={{
                  display: 'inline-flex', alignItems: 'center', gap: 1,
                  bgcolor: '#e7f8f0', color: '#0b7a4e',
                  px: 1.2, py: 0.5, borderRadius: 1, mb: 2,
                }}
              >
                <Typography sx={{ fontSize: '12px', fontWeight: 600 }}>
                  Customer saves ₹{savingsAmount.toLocaleString('en-IN')} ({savingsPercent}% OFF)
                </Typography>
              </Box>
            )}

            <Box sx={{ mt: showSavings ? 0 : 1 }}>
              <TextField
                size="small" label="Cost per item" type="number"
                value={form.costPrice}
                onChange={(e) => update('costPrice', e.target.value)}
                helperText="Customers won't see this"
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><Typography sx={{ fontSize: '13px' }}>₹</Typography></InputAdornment> } }}
                sx={{ ...inputSx, maxWidth: { sm: '50%' } }}
              />
            </Box>
          </SectionCard>

          <SectionCard title="Inventory">
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 }}>
              <TextField
                size="small" label="SKU (Stock Keeping Unit)"
                value={form.sku}
                onChange={(e) => update('sku', e.target.value)}
                slotProps={{ input: { sx: { fontFamily: 'monospace' } } }}
                sx={inputSpaciousSx}
              />
              <TextField
                size="small" label="Quantity" type="number"
                value={form.stock}
                disabled={!form.trackInventory}
                onChange={(e) => update('stock', e.target.value)}
                sx={inputSpaciousSx}
              />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 1, alignItems: 'center' }}>
              <TextField
                size="small" label="Low stock threshold" type="number"
                value={form.lowStockThreshold}
                disabled={!form.trackInventory}
                onChange={(e) => update('lowStockThreshold', e.target.value)}
                sx={inputSpaciousSx}
              />
              <FormControlLabel
                control={<Switch size="small" checked={form.trackInventory} onChange={(e) => update('trackInventory', e.target.checked)} />}
                label={<Typography sx={{ fontSize: '13px' }}>Track quantity</Typography>}
              />
            </Box>
          </SectionCard>

          {form.type === 'variable' && (
            <SectionCard
              title="Variants"
              action={
                <Button
                  size="small"
                  startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                  onClick={addVariant}
                  sx={{ fontSize: '12px' }}
                >
                  Add variant
                </Button>
              }
            >
              {form.variants.length === 0 ? (
                <Typography sx={{ fontSize: '12px', color: '#6b7280', textAlign: 'center', py: 3 }}>
                  No variants yet. Add a variant to give this product different options like size or color.
                </Typography>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {form.variants.map((v, i) => (
                    <Paper
                      key={i}
                      variant="outlined"
                      sx={{ p: 1.5, borderRadius: 1.5, boxShadow: 'none', border: '1px solid #e5e7eb' }}
                    >
                      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                        {/* Image upload thumbnail (click to upload) */}
                        <Box
                          component="label"
                          htmlFor={`variant-image-${i}`}
                          sx={{
                            width: 72, height: 72, borderRadius: 1,
                            border: '1px dashed #d1d5db', bgcolor: '#f7f8fa',
                            overflow: 'hidden', flexShrink: 0, cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            position: 'relative',
                            '&:hover': { borderColor: '#d1d5db', bgcolor: '#f2f4f8' },
                          }}
                        >
                          {v.imageUrl ? (
                            <img
                              src={v.imageUrl}
                              alt=""
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            <Box sx={{ textAlign: 'center', px: 0.5 }}>
                              <UploadIcon sx={{ fontSize: 18, color: '#6b7280' }} />
                              <Typography sx={{ fontSize: '9px', color: '#6b7280', display: 'block', lineHeight: 1.2, mt: 0.3 }}>
                                Upload
                              </Typography>
                            </Box>
                          )}
                          {v.uploading && (
                            <Box sx={{
                              position: 'absolute', inset: 0,
                              bgcolor: 'rgba(255,255,255,0.85)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                              <CircularProgress size={18} />
                            </Box>
                          )}
                          <input
                            id={`variant-image-${i}`}
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) => uploadVariantImage(i, e.target.files?.[0])}
                          />
                        </Box>

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1, mb: 1 }}>
                            <TextField
                              size="small" placeholder="Variant name (e.g. Red - Large)"
                              value={v.name || ''}
                              onChange={(e) => updateVariant(i, 'name', e.target.value)}
                              sx={inputSx}
                            />
                            <TextField
                              size="small" placeholder="SKU"
                              value={v.sku}
                              onChange={(e) => updateVariant(i, 'sku', e.target.value)}
                              slotProps={{ input: { sx: { fontFamily: 'monospace' } } }}
                              sx={inputSx}
                            />
                          </Box>
                          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1, mb: 1 }}>
                            <TextField
                              size="small" placeholder="Option name (e.g. Size)"
                              value={v.attrKey}
                              onChange={(e) => updateVariant(i, 'attrKey', e.target.value)}
                              sx={inputSx}
                            />
                            <TextField
                              size="small" placeholder="Option value (e.g. Large)"
                              value={v.attrValue}
                              onChange={(e) => updateVariant(i, 'attrValue', e.target.value)}
                              sx={inputSx}
                            />
                          </Box>
                          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 1 }}>
                            <TextField
                              size="small" placeholder="Price" type="number"
                              value={v.regularPrice}
                              onChange={(e) => updateVariant(i, 'regularPrice', e.target.value)}
                              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Typography sx={{ fontSize: '13px' }}>₹</Typography></InputAdornment> } }}
                              sx={inputSx}
                            />
                            <TextField
                              size="small" placeholder="Sale price" type="number"
                              value={v.salePrice}
                              onChange={(e) => updateVariant(i, 'salePrice', e.target.value)}
                              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Typography sx={{ fontSize: '13px' }}>₹</Typography></InputAdornment> } }}
                              sx={inputSx}
                            />
                            <TextField
                              size="small" placeholder="Stock" type="number"
                              value={v.stock}
                              onChange={(e) => updateVariant(i, 'stock', e.target.value)}
                              sx={inputSx}
                            />
                          </Box>
                        </Box>

                        <IconButton
                          size="small"
                          onClick={() => removeVariant(i)}
                          sx={{ width: 28, height: 28, color: '#c01821' }}
                          title="Remove variant"
                        >
                          <DeleteIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Box>
                    </Paper>
                  ))}
                </Box>
              )}
            </SectionCard>
          )}

          <SectionCard title="Search engine listing">
            <Typography sx={{ fontSize: '12px', color: '#5b6270', mb: 2 }}>
              Add a title and description to see how this product might appear in a search engine listing.
            </Typography>
            <TextField
              fullWidth size="small" label="Page title"
              value={form.metaTitle}
              onChange={(e) => update('metaTitle', e.target.value)}
              sx={{ ...inputSx, mb: 2 }}
            />
            <TextField
              fullWidth size="small" label="Meta description" multiline rows={3}
              value={form.metaDescription}
              onChange={(e) => update('metaDescription', e.target.value)}
              sx={{ ...inputSx, mb: 2 }}
            />
            <TextField
              fullWidth size="small" label="URL handle (slug)"
              value={form.slug}
              onChange={(e) => updateSlug(e.target.value)}
              helperText={slugTouched ? 'Custom — will not auto-update from title' : 'Auto-generated from title'}
              slotProps={{ input: { sx: { fontFamily: 'monospace' } } }}
              sx={inputSx}
            />
          </SectionCard>
        </Box>

        {/* Side column */}
        <Box sx={{ width: { xs: '100%', md: 320 }, flexShrink: 0 }}>
          <SectionCard title="Status">
            <FormControl fullWidth size="small" sx={inputSx}>
              <Select
                value={form.status}
                onChange={(e) => update('status', e.target.value)}
                sx={{ fontSize: '13px' }}
              >
                <MenuItem value="active" sx={{ fontSize: '13px' }}>Active</MenuItem>
                <MenuItem value="draft" sx={{ fontSize: '13px' }}>Draft</MenuItem>
                <MenuItem value="archived" sx={{ fontSize: '13px' }}>Archived</MenuItem>
              </Select>
            </FormControl>
          </SectionCard>

          <SectionCard title="Product organization">
            <FormControl fullWidth size="small" sx={{ ...inputSx, mb: 2 }}>
              <InputLabel sx={{ fontSize: '13px' }}>Category</InputLabel>
              <Select
                value={form.category}
                label="Category"
                onChange={(e) => update('category', e.target.value)}
                sx={{ fontSize: '13px' }}
              >
                <MenuItem value="" sx={{ fontSize: '13px' }}><em>None</em></MenuItem>
                {categories.map((c) => (
                  <MenuItem key={c._id} value={c._id} sx={{ fontSize: '13px' }}>{c.name}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small" sx={{ ...inputSx, mb: 2 }}>
              <InputLabel sx={{ fontSize: '13px' }}>Product type</InputLabel>
              <Select
                value={form.type}
                label="Product type"
                onChange={(e) => update('type', e.target.value)}
                sx={{ fontSize: '13px' }}
              >
                <MenuItem value="simple" sx={{ fontSize: '13px' }}>Simple</MenuItem>
                <MenuItem value="variable" sx={{ fontSize: '13px' }}>Variable</MenuItem>
                <MenuItem value="digital" sx={{ fontSize: '13px' }}>Digital</MenuItem>
                <MenuItem value="grouped" sx={{ fontSize: '13px' }}>Grouped</MenuItem>
              </Select>
            </FormControl>

            <Typography sx={{ fontSize: '12px', color: '#5b6270', mb: 0.5 }}>Tags</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
              {form.tags.map((t) => (
                <Chip key={t} label={t} size="small" onDelete={() => removeTag(t)}
                  sx={{ fontSize: '11px', height: 22 }} />
              ))}
            </Box>
            <TextField
              fullWidth size="small" placeholder="Type a tag and press Enter"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
              sx={inputSx}
            />
          </SectionCard>

          <SectionCard title="Visibility">
            <FormControlLabel
              control={<Switch size="small" checked={form.isFeatured} onChange={(e) => update('isFeatured', e.target.checked)} />}
              label={<Typography sx={{ fontSize: '13px' }}>Featured product</Typography>}
            />
          </SectionCard>
        </Box>
      </Box>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete product?"
        message={`"${form.name}" will be archived. You can restore it later.`}
        confirmLabel="Delete"
        destructive
        loading={deleteMut.isPending}
        onConfirm={() => id && deleteMut.mutate(id)}
        onClose={() => setConfirmDelete(false)}
      />
    </Box>
  );
}
