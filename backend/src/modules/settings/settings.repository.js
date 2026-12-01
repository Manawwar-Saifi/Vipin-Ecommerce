import Settings from './settings.model.js';

/** Get settings (creates default if none exists) */
export const get = async () => {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({});
  }
  return settings;
};

/** Update settings (upsert — create if doesn't exist) */
export const update = (data) =>
  Settings.findOneAndUpdate({}, data, {
    returnDocument: 'after',
    upsert: true,
    runValidators: true,
  });
