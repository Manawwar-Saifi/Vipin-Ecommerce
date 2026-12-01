import ActivityLog from './activityLog.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';

export const findAll = (queryParams) => {
  const query = ActivityLog.find().populate('user', 'firstName lastName email role');
  return new QueryBuilder(query, queryParams)
    .filter()
    .sort()
    .paginate()
    .execute();
};

export const create = (data) => ActivityLog.create(data);

export const deleteOlderThan = (date) => ActivityLog.deleteMany({ createdAt: { $lt: date } });
