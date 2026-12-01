import Integration from './integration.model.js';

export const findAll = () => Integration.find().sort('providerId');
export const findByProviderId = (providerId) => Integration.findOne({ providerId });
export const upsert = (providerId, data) =>
  Integration.findOneAndUpdate(
    { providerId },
    { ...data, providerId },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
export const remove = (providerId) => Integration.deleteOne({ providerId });
