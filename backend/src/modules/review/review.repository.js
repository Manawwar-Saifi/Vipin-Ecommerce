import Review from './review.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';

export const findByProduct = (productId, queryParams) => {
  const query = Review.find({ product: productId, adminApproved: true })
    .populate('user', 'firstName lastName avatar');
  return new QueryBuilder(query, queryParams)
    .sort()
    .paginate()
    .execute();
};

export const findByUser = (userId) =>
  Review.find({ user: userId }).populate('product', 'name slug images').sort('-createdAt');

export const findById = (id) =>
  Review.findById(id).populate('user', 'firstName lastName avatar');

export const findByUserAndProduct = (userId, productId) =>
  Review.findOne({ user: userId, product: productId });

export const create = (data) => Review.create(data);

export const update = (id, data) =>
  Review.findByIdAndUpdate(id, data, { returnDocument: 'after' });

export const remove = (id) => Review.findByIdAndDelete(id);

export const save = (review) => review.save();

/** Aggregate rating stats for a product */
export const aggregateRatings = (productId) =>
  Review.aggregate([
    { $match: { product: productId, adminApproved: true } },
    {
      $group: {
        _id: null,
        average: { $avg: '$rating' },
        count: { $sum: 1 },
        r1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
        r2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
        r3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
        r4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
        r5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
      },
    },
  ]);

// Admin
export const findAllForAdmin = (queryParams) => {
  const query = Review.find()
    .populate('user', 'firstName lastName email')
    .populate('product', 'name slug');
  return new QueryBuilder(query, queryParams)
    .filter()
    .sort()
    .paginate()
    .execute();
};
