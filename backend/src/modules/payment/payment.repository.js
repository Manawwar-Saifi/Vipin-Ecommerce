import Payment from './payment.model.js';

export const findByOrder = (orderId) => Payment.findOne({ order: orderId });
export const findByUser = (userId) => Payment.find({ user: userId }).sort('-createdAt');
export const findById = (id) => Payment.findById(id);
export const findByRzpOrderId = (rzpOrderId) =>
  Payment.findOne({ 'metadata.rzpOrderId': rzpOrderId });
export const create = (data) => Payment.create(data);
export const update = (id, data) =>
  Payment.findByIdAndUpdate(id, data, { returnDocument: 'after' });
export const save = (payment) => payment.save();
