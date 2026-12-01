import Banner from './banner.model.js';

export const findAll = () => Banner.find().sort('sortOrder -createdAt');

export const findActive = (position) => {
  const now = new Date();
  const filter = {
    isActive: true,
    $or: [
      { startDate: null, endDate: null },
      { startDate: { $lte: now }, endDate: null },
      { startDate: null, endDate: { $gte: now } },
      { startDate: { $lte: now }, endDate: { $gte: now } },
    ],
  };
  if (position) filter.position = position;
  return Banner.find(filter).sort('sortOrder');
};

export const findById = (id) => Banner.findById(id);
export const create = (data) => Banner.create(data);
export const update = (id, data) => Banner.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });
export const remove = (id) => Banner.findByIdAndDelete(id);
