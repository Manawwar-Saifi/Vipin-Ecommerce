import mongoose from 'mongoose';
import env from '../config/env.js';
import Category from '../modules/category/category.model.js';
import Brand from '../modules/brand/brand.model.js';
import Tag from '../modules/tag/tag.model.js';
import Product from '../modules/product/product.model.js';
import Coupon from '../modules/coupon/coupon.model.js';
import Banner from '../modules/banner/banner.model.js';
import Page from '../modules/page/page.model.js';

/**
 * Store data seed — categories, brands, tags, products, coupons, banners, pages.
 *
 *   npm run seed:data            # upsert (safe to run repeatedly)
 *   npm run seed:data -- --force # wipe catalog collections first, then seed
 *
 * Idempotent by design: every document is matched by slug/code and upserted,
 * so re-running never creates duplicates. Products are only wiped with
 * --force (orders/reviews that reference them are NOT touched).
 *
 * Admin user is seeded separately by `npm run seed:admin`.
 */

const FORCE = process.argv.includes('--force');
const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
const daysAgo = (d) => new Date(now - d * DAY);
const daysAhead = (d) => new Date(now + d * DAY);

// ── Helpers ──────────────────────────────────────────────────────────
const img = (text, bg = '0b1220', fg = '2f8cff', size = '600x600') =>
  `https://placehold.co/${size}/${bg}/${fg}?text=${encodeURIComponent(text)}`;

const upsert = (Model, filter, data) =>
  Model.findOneAndUpdate(filter, { $set: data }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });

// ── Categories ───────────────────────────────────────────────────────
const CATEGORY_TREE = [
  {
    key: 'earbuds',
    slug: 'earbuds',
    name: 'Earbuds',
    description: 'True wireless, wired and gaming earbuds for every listening style.',
    sortOrder: 1,
    children: [
      { key: 'tws-earbuds', slug: 'tws-earbuds', name: 'TWS Earbuds', description: 'True wireless earbuds with charging cases, ANC and low-latency modes.', sortOrder: 1 },
      { key: 'wired-earphones', slug: 'wired-earphones', name: 'Wired Earphones', description: '3.5mm and USB-C wired earphones with inline mics.', sortOrder: 2 },
      { key: 'gaming-earbuds', slug: 'gaming-earbuds', name: 'Gaming Earbuds', description: 'Low-latency earbuds built for mobile and PC gaming.', sortOrder: 3 },
      { key: 'sports-earbuds', slug: 'sports-earbuds', name: 'Sports Earbuds', description: 'Sweat-proof earbuds with ear hooks and secure fits.', sortOrder: 4 },
    ],
  },
  {
    key: 'audio',
    slug: 'audio',
    name: 'Audio',
    description: 'Headphones, neckbands and speakers for music on the move.',
    sortOrder: 2,
    children: [
      { key: 'headphones', slug: 'headphones', name: 'Headphones', description: 'Over-ear and on-ear headphones with rich, detailed sound.', sortOrder: 1 },
      { key: 'neckbands', slug: 'neckbands', name: 'Neckbands', description: 'Flexible Bluetooth neckbands with all-day battery life.', sortOrder: 2 },
      { key: 'speakers', slug: 'speakers', name: 'Speakers', description: 'Portable Bluetooth speakers with deep bass.', sortOrder: 3 },
    ],
  },
  {
    key: 'accessories',
    slug: 'accessories',
    name: 'Accessories',
    description: 'Spare tips, cases and add-ons for your audio gear.',
    sortOrder: 3,
    children: [
      { key: 'ear-tips', slug: 'ear-tips', name: 'Ear Tips & Covers', description: 'Silicone and foam ear tips in every size.', sortOrder: 1 },
      { key: 'charging-cases', slug: 'charging-cases', name: 'Charging Cases', description: 'Replacement and spare charging cases for TWS earbuds.', sortOrder: 2 },
    ],
  },
];

// ── Brands ───────────────────────────────────────────────────────────
const BRANDS = [
  { slug: 'budswiser', name: 'BudsWiser', description: 'Official BudsWiser earbuds and audio store.', website: 'https://example.com/budswiser', logo: '/budswiser-logo-1.webp' },
  { slug: 'sonicecho', name: 'SonicEcho', description: 'Clear, balanced sound tuned for everyday listening.', website: 'https://example.com/sonicecho' },
  { slug: 'aurora-audio', name: 'Aurora Audio', description: 'Comfort-first wireless audio with soft-touch finishes.', website: 'https://example.com/auroraaudio' },
  { slug: 'pulseforge', name: 'PulseForge', description: 'Low-latency audio gear built for gamers.', website: 'https://example.com/pulseforge' },
  { slug: 'vibelab', name: 'VibeLab', description: 'Playful, colourful earbuds for workouts and commutes.', website: 'https://example.com/vibelab' },
  { slug: 'bassworks', name: 'BassWorks', description: 'Bass-heavy headphones, neckbands and speakers.', website: 'https://example.com/bassworks' },
];

// ── Tags ─────────────────────────────────────────────────────────────
const TAGS = [
  'tws', 'bluetooth-5.3', 'anc', 'noise-cancelling',
  'gaming', 'water-resistant', 'bestseller', 'new-arrival',
];

// ── Products ─────────────────────────────────────────────────────────
// price in INR. `featured` powers /products/featured, `salePrice` < regularPrice
// powers /products/deals, `publishedDays` powers /products/new-arrivals.
const PRODUCTS = [
  {
    name: 'BudsWiser AuraPods Pro ANC TWS Earbuds',
    category: 'tws-earbuds', brand: 'budswiser',
    regularPrice: 4999, salePrice: 3999, stock: 37,
    featured: true, soldCount: 214, rating: [4.8, 186], publishedDays: 1,
    tags: ['tws', 'bluetooth-5.3', 'anc', 'bestseller'],
    short: 'Hybrid-ANC true wireless earbuds with 42dB noise cancelling and four colour options.',
    description:
      '<p>The <strong>BudsWiser AuraPods Pro</strong> pairs 11mm drivers with hybrid ANC that cuts up to 42dB of street and cabin noise. Choose your colour below — each variant ships with its own SKU, price and stock level.</p>' +
      '<ul><li>11mm composite drivers with spatial audio mode</li><li>Bluetooth 5.3, dual-device switching</li><li>Hybrid ANC up to 42dB with transparency mode</li><li>6-mic ENC for clear calls</li><li>Up to 8 hours per charge, 38 hours with the USB-C case</li><li>IPX5 water resistant, 60ms low-latency game mode</li></ul>',
    hasVariants: true,
    variantAttributes: ['Color'],
    variants: [
      { sku: 'BW-0001-BLK', attributes: [{ key: 'Color', value: 'Black' }], regularPrice: 4999, salePrice: 3999, stock: 18 },
      { sku: 'BW-0001-WHT', attributes: [{ key: 'Color', value: 'White' }], regularPrice: 4999, salePrice: 3999, stock: 12 },
      { sku: 'BW-0001-BLU', attributes: [{ key: 'Color', value: 'Blue' }], regularPrice: 4999, salePrice: 4299, stock: 7 },
      { sku: 'BW-0001-RED', attributes: [{ key: 'Color', value: 'Red' }], regularPrice: 4999, salePrice: 3999, stock: 0 },
    ],
    weight: 45,
    dimensions: { length: 7, width: 7, height: 3, unit: 'cm' },
  },
  {
    name: 'BudsWiser BassDrop 40 TWS Earbuds',
    category: 'tws-earbuds', brand: 'budswiser',
    regularPrice: 2499, salePrice: 1799, stock: 58,
    featured: true, soldCount: 168, rating: [4.6, 132], publishedDays: 4,
    tags: ['tws', 'bestseller'],
    short: 'Bass-forward true wireless earbuds with 42-hour total battery and punchy 13mm drivers.',
    description:
      '<p>Built for bass lovers, the <strong>BassDrop 40</strong> packs 13mm drivers tuned low without muddying the mids. The case holds enough charge for a full work week of commutes.</p>' +
      '<ul><li>13mm drivers with BassBoost EQ preset</li><li>Bluetooth 5.3 with 45ms low-latency game mode</li><li>9 hours per charge, 42 hours with the case</li><li>4-mic ENC calling, USB-C fast charge</li><li>IPX5 splash resistant</li></ul>',
    weight: 48,
    dimensions: { length: 7, width: 7, height: 3, unit: 'cm' },
  },
  {
    name: 'BudsWiser BassDrop 20 TWS Earbuds',
    category: 'tws-earbuds', brand: 'budswiser',
    regularPrice: 1499, salePrice: 1199, stock: 0,
    soldCount: 96, rating: [4.4, 74], publishedDays: 9,
    tags: ['tws'],
    short: 'Entry-level true wireless earbuds with 30-hour total battery — currently out of stock.',
    description:
      '<p>The everyday <strong>BassDrop 20</strong> keeps things simple: solid sound, a snug fit and a case that lasts days. A great first pair of TWS earbuds.</p>' +
      '<ul><li>12mm drivers</li><li>Bluetooth 5.3</li><li>7 hours per charge, 30 hours with the case</li><li>USB-C charging, dual-mic ENC</li><li>IPX4 splash resistant</li></ul>',
    weight: 42,
    dimensions: { length: 7, width: 7, height: 3, unit: 'cm' },
  },
  {
    name: 'SonicEcho AirTune Pro Wireless Earbuds',
    category: 'tws-earbuds', brand: 'sonicecho',
    regularPrice: 5999, salePrice: 4499, stock: 31,
    featured: true, soldCount: 121, rating: [4.7, 98], publishedDays: 3,
    tags: ['tws', 'anc', 'noise-cancelling'],
    short: 'Adaptive noise-cancelling earbuds with a 45dB ceiling and a natural transparency mode.',
    description:
      '<p>The <strong>AirTune Pro</strong> reads your surroundings and adjusts cancellation up to 45dB automatically, so office chatter fades without that underwater feeling.</p>' +
      '<ul><li>10mm drivers with adaptive ANC (up to 45dB)</li><li>Bluetooth 5.3, multipoint connections</li><li>9 hours per charge, 40 hours with the case</li><li>6-mic array for calls, USB-C fast charge</li><li>IPX5 water resistant</li></ul>',
    weight: 46,
    dimensions: { length: 7, width: 7, height: 3, unit: 'cm' },
  },
  {
    name: 'Aurora Audio PulseBuds ANC Earbuds',
    category: 'tws-earbuds', brand: 'aurora-audio',
    regularPrice: 6999, salePrice: 5599, stock: 24,
    featured: true, soldCount: 77, rating: [4.7, 58], publishedDays: 6,
    tags: ['tws', 'anc', 'noise-cancelling', 'new-arrival'],
    short: 'Comfort-first ANC earbuds with memory-foam tips and 36 hours of total listening time.',
    description:
      '<p><strong>PulseBuds ANC</strong> combine soft-touch ergonomics with 40dB hybrid cancellation. Memory-foam tips seal out the world; the slim case slips into a jeans pocket.</p>' +
      '<ul><li>13mm drivers with hybrid ANC up to 40dB</li><li>Bluetooth 5.3, dual-device switching</li><li>8 hours per charge, 36 hours with the case</li><li>4-mic ENC calling, USB-C</li><li>IPX6 water resistant</li></ul>',
    weight: 47,
    dimensions: { length: 7, width: 7, height: 3, unit: 'cm' },
  },
  {
    name: 'PulseForge Strike Low-Latency Gaming Earbuds',
    category: 'gaming-earbuds', brand: 'pulseforge',
    regularPrice: 3499, salePrice: 2799, stock: 45,
    soldCount: 134, rating: [4.7, 110], publishedDays: 5,
    tags: ['gaming', 'tws', 'bestseller'],
    short: '38ms gaming earbuds with a dedicated game mode, glowing case and ENC team chat.',
    description:
      '<p>The <strong>PulseForge Strike</strong> drops wireless audio to 38ms in game mode, so gunfire and footsteps land together. Team chat stays clean thanks to dual-mic ENC.</p>' +
      '<ul><li>10mm gaming-tuned drivers</li><li>Bluetooth 5.3 with 38ms game mode</li><li>7 hours per charge, 28 hours with the case</li><li>Dual-mic ENC, USB-C charging</li><li>IPX5 water resistant</li></ul>',
    weight: 52,
    dimensions: { length: 8, width: 8, height: 4, unit: 'cm' },
  },
  {
    name: 'PulseForge Rush Wired Gaming Earbuds',
    category: 'gaming-earbuds', brand: 'pulseforge',
    regularPrice: 1299, salePrice: 1049, stock: 0,
    soldCount: 58, rating: [4.3, 41], publishedDays: 12,
    tags: ['gaming'],
    short: 'Zero-latency wired gaming earbuds with an inline flip-to-mute mic and braided cable.',
    description:
      '<p>Plug in and forget about battery life. The <strong>PulseForge Rush</strong> runs straight off your jack with zero wireless latency and a flip-to-mute inline mic.</p>' +
      '<ul><li>10mm drivers, 32Ω impedance</li><li>3.5mm jack with 1.2m braided cable</li><li>Inline flip-to-mute microphone</li><li>Passive noise isolation up to 26dB</li><li>In-line volume wheel</li></ul>',
    weight: 18,
    dimensions: { length: 14, width: 10, height: 3, unit: 'cm' },
  },
  {
    name: 'VibeLab RunFlex Sports Earbuds IPX7',
    category: 'sports-earbuds', brand: 'vibelab',
    regularPrice: 2999, salePrice: 2299, stock: 62,
    soldCount: 89, rating: [4.5, 67], publishedDays: 7,
    tags: ['water-resistant', 'tws', 'bestseller'],
    short: 'Ear-hook sports earbuds rated IPX7 for sweat and rain, with a secure no-slip fit.',
    description:
      '<p>Flex the ear hooks into place and the <strong>RunFlex</strong> stays put through sprints, sets and monsoon runs. Fully washable under a tap thanks to IPX7.</p>' +
      '<ul><li>12mm drivers with punchy bass tuning</li><li>Bluetooth 5.3</li><li>9 hours per charge, 36 hours with the case</li><li>IPX7 sweat and water resistant</li><li>ENC dual-mic calling, USB-C</li></ul>',
    weight: 54,
    dimensions: { length: 8, width: 8, height: 4, unit: 'cm' },
  },
  {
    name: 'BassWorks IronGrip Bluetooth Neckband',
    category: 'neckbands', brand: 'bassworks',
    regularPrice: 1999, salePrice: 1599, stock: 74,
    soldCount: 102, rating: [4.5, 83], publishedDays: 11,
    tags: ['bluetooth-5.3', 'bestseller'],
    short: 'Magnetic-neckband earphones with 18 hours of battery and deep 12mm bass drivers.',
    description:
      '<p>The <strong>IronGrip</strong> rests the battery across your shoulders and keeps 18 hours of playback on tap. Magnetic buds click together when idle.</p>' +
      '<ul><li>12mm drivers with BassWorks low-end tuning</li><li>Bluetooth 5.3, dual-device connections</li><li>18 hours playback, USB-C fast charge</li><li>Magnetic buds with inline remote</li><li>IPX5 sweat resistant</li></ul>',
    weight: 36,
    dimensions: { length: 16, width: 10, height: 4, unit: 'cm' },
  },
  {
    name: 'SonicEcho StudioMax Over-Ear Headphones',
    category: 'headphones', brand: 'sonicecho',
    regularPrice: 12999, salePrice: 10999, stock: 14,
    soldCount: 64, rating: [4.8, 52], publishedDays: 8,
    tags: ['anc', 'noise-cancelling'],
    short: '40mm over-ear headphones with hybrid ANC, 50-hour battery and plush memory-foam cups.',
    description:
      '<p>The <strong>StudioMax</strong> is our reference over-ear: 40mm drivers, hybrid ANC up to 45dB and ear cups you can wear for a full album side — or a full flight.</p>' +
      '<ul><li>40mm drivers with Hi-Res Audio certification</li><li>Hybrid ANC up to 45dB</li><li>50 hours playback with ANC off, 35 hours with ANC on</li><li>Bluetooth 5.3 plus 3.5mm wired mode</li><li>USB-C charging, 4-mic call array</li></ul>',
    weight: 260,
    dimensions: { length: 22, width: 20, height: 9, unit: 'cm' },
  },
  {
    name: 'Aurora Audio CloudPuff Wireless Headphones',
    category: 'headphones', brand: 'aurora-audio',
    regularPrice: 7999, salePrice: 6399, stock: 19,
    soldCount: 43, rating: [4.6, 31], publishedDays: 15,
    tags: ['bluetooth-5.3'],
    short: 'Lightweight on-ear headphones with 40 hours of battery and cloud-soft ear cushions.',
    description:
      '<p>At 210g the <strong>CloudPuff</strong> barely registers on your head, and the cushioned cups stay comfortable well past the 40-hour battery mark.</p>' +
      '<ul><li>40mm drivers with balanced tuning</li><li>Bluetooth 5.3</li><li>40 hours playback, USB-C charge</li><li>Foldable design with travel pouch</li><li>Inline mic for calls</li></ul>',
    weight: 210,
    dimensions: { length: 20, width: 18, height: 8, unit: 'cm' },
  },
  {
    name: 'BassWorks BoomCan Portable Speaker',
    category: 'speakers', brand: 'bassworks',
    regularPrice: 4499, salePrice: 3599, stock: 36,
    soldCount: 66, rating: [4.6, 48], publishedDays: 13,
    tags: ['water-resistant', 'bestseller'],
    short: 'IPX7 portable Bluetooth speaker with a 65mm driver, passive radiator and 20-hour battery.',
    description:
      '<p>The <strong>BoomCan</strong> throws a 65mm driver plus passive radiator into a can-sized body — room-filling sound that survives poolside mishaps.</p>' +
      '<ul><li>65mm full-range driver with passive radiator</li><li>Bluetooth 5.3 with TWS stereo mode</li><li>20 hours playtime, USB-C charging</li><li>IPX7 waterproof, floating design</li><li>Integrated microphone for calls</li></ul>',
    weight: 560,
    dimensions: { length: 12, width: 12, height: 14, unit: 'cm' },
  },
  {
    name: 'VibeLab WireTone Wired Earphones',
    category: 'wired-earphones', brand: 'vibelab',
    regularPrice: 799, salePrice: null, stock: 110,
    soldCount: 57, rating: [4.2, 45], publishedDays: 20,
    tags: [],
    short: 'No-nonsense 3.5mm earphones with a 1.2m cable and an inline single mic.',
    description:
      '<p>Straightforward wired earphones for devices that still keep a jack — or for zero-battery listening at your desk.</p>' +
      '<ul><li>14mm dynamic drivers</li><li>3.5mm plug, 1.2m cable</li><li>Inline single-button microphone</li><li>32Ω impedance, passive isolation</li><li>Three ear-tip sizes included</li></ul>',
    weight: 15,
    dimensions: { length: 14, width: 10, height: 3, unit: 'cm' },
  },
  {
    name: 'BudsWiser ClearTone Wired Earphones',
    category: 'wired-earphones', brand: 'budswiser',
    regularPrice: 999, salePrice: 799, stock: 88,
    soldCount: 142, rating: [4.7, 124], publishedDays: 10,
    tags: ['bestseller'],
    short: 'USB-C earphones with a built-in DAC, 14mm drivers and an inline mic for calls.',
    description:
      '<p>The <strong>ClearTone</strong> plugs into any USB-C port and decodes audio on board, so you get clean digital sound without a bulky adapter.</p>' +
      '<ul><li>Built-in DAC, up to 24-bit/96kHz playback</li><li>14mm drivers with clear vocal tuning</li><li>USB-C connector, 1.2m cable</li><li>Inline mic with volume controls</li><li>Braided cable, three tip sizes</li></ul>',
    weight: 16,
    dimensions: { length: 14, width: 10, height: 3, unit: 'cm' },
  },
  {
    name: 'BudsWiser GripTips Silicone Ear Tips',
    category: 'ear-tips', brand: 'budswiser',
    regularPrice: 799, salePrice: 649, stock: 0,
    soldCount: 38, rating: [4.4, 27], publishedDays: 25,
    tags: [],
    short: 'Replacement silicone ear tips in S/M/L plus wing grips, fits 4.5–6mm nozzles.',
    description:
      '<p>Lost a tip or want a tighter seal? The <strong>GripTips</strong> pack replaces both buds and adds wing grips for active use.</p>' +
      '<ul><li>Medical-grade silicone, three sizes (S/M/L)</li><li>Fits earbuds with 4.5–6mm nozzles</li><li>Includes two pairs of wing grips</li><li>Washable and reusable</li><li>Two pairs per size, six pairs total</li></ul>',
    weight: 8,
    dimensions: { length: 10, width: 8, height: 2, unit: 'cm' },
  },
  {
    name: 'BudsWiser ChargeCase Duo Charging Case',
    category: 'charging-cases', brand: 'budswiser',
    regularPrice: 1799, salePrice: 1499, stock: 27,
    soldCount: 22, rating: [4.1, 16], publishedDays: 30,
    tags: ['new-arrival'],
    short: 'Spare 600mAh charging case for BassDrop-series earbuds with USB-C and LED indicators.',
    description:
      '<p>Misplaced your case? The <strong>ChargeCase Duo</strong> re-pairs with BassDrop-series earbuds in seconds and carries three full refills.</p>' +
      '<ul><li>600mAh battery, three full earbud refills</li><li>USB-C charging input</li><li>Four-LED battery indicator</li><li>Compatible with BassDrop 20 and BassDrop 40</li><li>Compact 6 × 6 × 3cm body</li></ul>',
    weight: 45,
    dimensions: { length: 7, width: 7, height: 3, unit: 'cm' },
  },
];

// ── Coupons ──────────────────────────────────────────────────────────
const COUPONS = [
  {
    code: 'WELCOME10', description: '10% off your first order',
    type: 'percentage', value: 10, minOrderAmount: 500,
    usageLimit: null, usageLimitPerUser: 5,
    startsAt: daysAgo(7), expiresAt: daysAhead(365),
  },
  {
    code: 'BUDS200', description: 'Flat ₹200 off on orders above ₹1500',
    type: 'fixed', value: 200, minOrderAmount: 1500,
    usageLimit: 500, usageLimitPerUser: 2,
    startsAt: daysAgo(15), expiresAt: daysAhead(90),
  },
  {
    code: 'FREESHIP', description: 'Free shipping on orders above ₹999',
    type: 'free_shipping', value: 0, minOrderAmount: 999,
    usageLimit: null, usageLimitPerUser: 10,
    startsAt: daysAgo(30), expiresAt: daysAhead(180),
  },
];

// ── Banners ──────────────────────────────────────────────────────────
const BANNERS = [
  {
    title: 'Festive Audio Sale — up to 40% off ANC Earbuds',
    image: '/budswiser-logo-1.webp',
    link: '/products', position: 'hero', sortOrder: 0, isActive: true,
  },
  {
    title: 'New Arrivals in Wireless Audio',
    image: img('New Arrivals · Wireless Audio', '0b1220', '2f8cff', '1600x500'),
    link: '/products?sort=newest', position: 'hero', sortOrder: 1, isActive: true,
  },
  {
    title: 'Free shipping over ₹999',
    image: img('Free Shipping over ₹999', '0f172a', '38bdf8', '600x400'),
    link: '/products', position: 'sidebar', sortOrder: 0, isActive: true,
  },
];

// ── Static pages ─────────────────────────────────────────────────────
const PAGES = [
  {
    title: 'About Us', slug: 'about-us', isPublished: true, sortOrder: 1,
    metaDescription: 'The story behind BudsWiser and our range of earbuds, headphones and audio accessories.',
    content:
      '<h2>About BudsWiser</h2>' +
      '<p>BudsWiser builds affordable audio gear — true wireless earbuds, neckbands, headphones and portable speakers — tuned by listeners who commute, game and work out.</p>' +
      '<p>Every product is quality checked before dispatch and ships with a 1-year warranty, a 15-day return window and free spare ear tips on request.</p>',
  },
  {
    title: 'Contact Us', slug: 'contact-us', isPublished: true, sortOrder: 2,
    metaDescription: 'Get in touch with the BudsWiser support team by email or phone, Mon–Sat.',
    content:
      '<h2>Contact Us</h2>' +
      '<p>Email: <strong>support@budswiser.com</strong><br/>Phone: <strong>+91 98765 43210</strong><br/>Mon–Sat, 10am–7pm IST</p>' +
      '<p>For order status please include your order number.</p>',
  },
  {
    title: 'Shipping Policy', slug: 'shipping-policy', isPublished: true, sortOrder: 3,
    metaDescription: 'Shipping timelines, charges and tracking for orders across India.',
    content:
      '<h2>Shipping Policy</h2>' +
      '<ul><li>Free shipping on orders above ₹999</li><li>Dispatched within 24–48 working hours</li><li>Delivered in 2–7 working days across India</li><li>Tracking link sent by email and SMS</li></ul>',
  },
  {
    title: 'Returns & Refunds', slug: 'returns-policy', isPublished: true, sortOrder: 4,
    metaDescription: '15-day returns, replacement rules and refund timelines for audio products.',
    content:
      '<h2>Returns & Refunds</h2>' +
      '<ul><li>15-day return window from delivery</li><li>Item must be unused and in original packaging with all accessories</li><li>In-ear products can be opened only for fit checks</li><li>Refund issued within 5–7 working days of pickup</li><li>Free reverse pickup for factory defects</li></ul>',
  },
];

// ── Seed runner ──────────────────────────────────────────────────────
async function run() {
  await mongoose.connect(env.mongoUri);
  console.log(`✓ Connected to ${env.mongoUri.replace(/\/\/[^@]*@/, '//***@')}`);

  if (FORCE) {
    if (env.isProd && !process.argv.includes('--yes-wipe-production')) {
      console.error('✖ Refusing to wipe catalog collections in production.');
      console.error('  Add --yes-wipe-production if you really mean it.');
      process.exit(1);
    }
    console.log('--force: wiping catalog collections…');
    await Promise.all([
      Product.deleteMany({}),
      Category.deleteMany({}),
      Brand.deleteMany({}),
      Tag.deleteMany({}),
      Coupon.deleteMany({}),
      Banner.deleteMany({}),
      Page.deleteMany({}),
    ]);
  }

  // Categories (roots first, then children)
  const catIds = {};
  for (const root of CATEGORY_TREE) {
    const doc = await upsert(Category, { slug: root.slug }, {
      name: root.name, slug: root.slug, description: root.description,
      parent: null, isActive: true, sortOrder: root.sortOrder,
      image: img(root.name, '0b1220', '2f8cff', '800x600'),
    });
    catIds[root.key] = doc._id;
    for (const child of root.children || []) {
      const c = await upsert(Category, { slug: child.slug }, {
        name: child.name, slug: child.slug, description: child.description,
        parent: doc._id, isActive: true, sortOrder: child.sortOrder,
        image: img(child.name, '0f172a', '38bdf8', '800x600'),
      });
      catIds[child.key] = c._id;
    }
  }
  console.log(`✓ Categories: ${await Category.countDocuments()}`);

  // Brands
  for (const b of BRANDS) {
    await upsert(Brand, { slug: b.slug }, {
      ...b, logo: b.logo || img(b.name, '0b1220', '2f8cff', '400x200'), isActive: true,
    });
  }
  console.log(`✓ Brands: ${await Brand.countDocuments()}`);

  // Tags
  for (const name of TAGS) {
    await upsert(Tag, { slug: name.toLowerCase().replace(/\s+/g, '-') }, {
      name, slug: name.toLowerCase().replace(/\s+/g, '-'), isActive: true,
    });
  }
  console.log(`✓ Tags: ${await Tag.countDocuments()}`);

  // Products
  const brandIds = Object.fromEntries(
    (await Brand.find({})).map((b) => [b.slug, b._id])
  );
  let created = 0;
  for (const [i, p] of PRODUCTS.entries()) {
    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const salePrice = p.salePrice ?? null;
    await upsert(Product, { slug }, {
      name: p.name,
      slug,
      description: p.description,
      shortDescription: p.short,
      regularPrice: p.regularPrice,
      salePrice,
      costPrice: Math.round(p.regularPrice * 0.55),
      taxable: true,
      taxClass: 'standard',
      images: [
        { url: img(p.name, '0b1220', '2f8cff'), alt: p.name, sortOrder: 0 },
        { url: img(`${p.name} · detail`, '0f172a', '38bdf8'), alt: `${p.name} detail view`, sortOrder: 1 },
      ],
      category: catIds[p.category],
      brand: brandIds[p.brand],
      tags: p.tags,
      sku: p.sku || `BW-${('0000' + (i + 1)).slice(-4)}`,
      stock: p.stock,
      lowStockThreshold: 10,
      trackInventory: true,
      allowBackorder: false,
      isPhysical: true,
      weight: p.weight ?? 45,
      weightUnit: 'g',
      dimensions: p.dimensions ?? { length: 7, width: 7, height: 3, unit: 'cm' },
      shippingClass: 'standard',
      hasVariants: !!p.hasVariants,
      variantAttributes: p.variantAttributes || [],
      variants: (p.variants || []).map((v, idx) => ({
        ...v,
        // schema auto-generates this on validate, which upserts skip
        name: v.name || (v.attributes || []).map((a) => a.value).join(' / '),
        stock: v.stock ?? 10,
        isActive: true,
        sortOrder: idx,
        images: [{ url: img(`${p.name} · ${v.attributes?.[0]?.value ?? idx}`, '111827', '9ca3af'), alt: p.name, sortOrder: 0 }],
      })),
      metaTitle: `${p.name} | BudsWiser`,
      metaDescription: p.short.slice(0, 155),
      status: 'active',
      publishedAt: daysAgo(p.publishedDays),
      isFeatured: !!p.featured,
      soldCount: p.soldCount,
      ratings: {
        average: p.rating[0],
        count: p.rating[1],
        distribution: {
          1: Math.round(p.rating[1] * 0.02),
          2: Math.round(p.rating[1] * 0.03),
          3: Math.round(p.rating[1] * 0.07),
          4: Math.round(p.rating[1] * 0.28),
          5: Math.round(p.rating[1] * 0.6),
        },
      },
      type: p.hasVariants ? 'variable' : 'simple',
    });
    created++;
  }
  console.log(`✓ Products: ${created} upserted (${await Product.countDocuments()} total)`);

  // Coupons
  for (const c of COUPONS) {
    await upsert(Coupon, { code: c.code }, { ...c, isActive: true, usedCount: 0 });
  }
  console.log(`✓ Coupons: ${await Coupon.countDocuments()}`);

  // Banners
  for (const b of BANNERS) {
    await upsert(Banner, { title: b.title }, b);
  }
  console.log(`✓ Banners: ${await Banner.countDocuments()}`);

  // Pages
  for (const pg of PAGES) {
    await upsert(Page, { slug: pg.slug }, pg);
  }
  console.log(`✓ Pages: ${await Page.countDocuments()}`);

  console.log('\n✓ Store data seeded. Try:');
  console.log('  GET http://localhost:5000/api/v1/products/featured?limit=4');
  console.log('  GET http://localhost:5000/api/v1/categories/tree');
  console.log('  GET http://localhost:5000/api/v1/pages/slug/about-us');

  await mongoose.disconnect();
  process.exit(0);
}

run().catch(async (err) => {
  console.error('✗ Seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
