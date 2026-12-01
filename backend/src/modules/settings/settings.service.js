import * as settingsRepo from './settings.repository.js';

export const get = () => settingsRepo.get();
export const update = (data) => settingsRepo.update(data);
