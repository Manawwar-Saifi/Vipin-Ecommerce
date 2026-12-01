import Shipping from './shipping.model.js';

export const findAll = () => Shipping.find().sort('baseRate');
export const findActive = () => Shipping.find({ isActive: true }).sort('baseRate');
export const findById = (id) => Shipping.findById(id);
export const findByType = (type) => Shipping.findOne({ type });
export const create = (data) => Shipping.create(data);
export const update = (id, data) =>
  Shipping.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });
export const remove = (id) => Shipping.findByIdAndDelete(id);
