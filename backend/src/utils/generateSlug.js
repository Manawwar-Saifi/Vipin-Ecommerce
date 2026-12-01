import slugify from 'slugify';

/**
 * Generate a URL-friendly slug.
 *
 * - If a custom slug is provided → sanitize and use it
 * - If no slug provided → auto-generate from the source string (name/title)
 * - If slug already exists in DB → append a short unique suffix
 *
 * @param {string} source - The name/title to generate slug from
 * @param {string} [customSlug] - Optional custom slug from admin
 * @param {import('mongoose').Model} Model - Mongoose model to check uniqueness
 * @param {string} [excludeId] - Exclude this document ID (for updates)
 * @returns {Promise<string>} - The final unique slug
 *
 * @example
 *   // Auto-generate from name
 *   const slug = await generateSlug('iPhone 16 Pro', '', Product);
 *   // → "iphone-16-pro"
 *
 *   // Custom slug from admin
 *   const slug = await generateSlug('iPhone 16 Pro', 'ip16pro', Product);
 *   // → "ip16pro"
 *
 *   // On update (exclude self from duplicate check)
 *   const slug = await generateSlug('iPhone 16 Pro', 'ip16pro', Product, product._id);
 *   // → "ip16pro" (won't conflict with itself)
 */

async function generateSlug(source, customSlug, Model, excludeId = null) {
  // Use custom slug if provided, otherwise auto-generate from source
  let slug = customSlug && customSlug.trim() !== ''
    ? slugify(customSlug, { lower: true, strict: true })
    : slugify(source, { lower: true, strict: true });

  // Check if slug already exists in DB
  const query = { slug };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  const existing = await Model.findOne(query).lean();

  if (existing) {
    // Append a short unique suffix to avoid collision
    const suffix = Date.now().toString(36);
    slug = `${slug}-${suffix}`;
  }

  return slug;
}

export default generateSlug;
