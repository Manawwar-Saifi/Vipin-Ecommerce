import Cart from './cart.model.js';

const POPULATE_ITEMS = {
  path: 'items.product',
  select: 'name slug images regularPrice salePrice stock hasVariants variants status',
};

export const findByUser = (userId) =>
  Cart.findOne({ user: userId }).populate(POPULATE_ITEMS);

export const findOrCreate = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

export const save = (cart) => cart.save();

export const clearCart = (userId) =>
  Cart.findOneAndUpdate({ user: userId }, { items: [] }, { returnDocument: 'after' });

export const deleteCart = (userId) =>
  Cart.findOneAndDelete({ user: userId });
