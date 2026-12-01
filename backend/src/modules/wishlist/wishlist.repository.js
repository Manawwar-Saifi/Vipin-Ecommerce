import Wishlist from './wishlist.model.js';

const POPULATE = {
  path: 'products',
  select: 'name slug images regularPrice salePrice ratings status',
};

export const findByUser = (userId) =>
  Wishlist.findOne({ user: userId }).populate(POPULATE);

export const findOrCreate = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] });
  }
  return wishlist;
};

export const save = (wishlist) => wishlist.save();
