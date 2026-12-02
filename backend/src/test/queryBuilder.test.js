/**
 * Unit tests for QueryBuilder's URL → Mongo filter translation.
 * Pure: builds Mongoose queries without connecting to a database.
 */
import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import QueryBuilder, { escapeRegex } from '../utils/QueryBuilder.js';

const Item = mongoose.models.QBItem
  || mongoose.model('QBItem', new mongoose.Schema({
    name: String, status: String, price: Number, password: String,
  }));

const build = (params, base = {}) => new QueryBuilder(Item.find(base), params);

describe('escapeRegex', () => {
  it('escapes regex metacharacters so input matches literally', () => {
    const re = new RegExp(escapeRegex('a.b(c)*'));
    expect(re.test('a.b(c)*')).toBe(true);
    expect(re.test('axb(c)')).toBe(false);
  });
});

describe('QueryBuilder.search', () => {
  it('does not throw on unbalanced regex input', () => {
    expect(() => build({ search: '(' }).search(['name'])).not.toThrow();
  });
});

describe('QueryBuilder.filter', () => {
  it('cannot override a filter the route locked (e.g. status: active)', () => {
    const filter = build({ status: 'draft' }, { status: 'active' }).filter().query.getFilter();
    expect(filter.status).toBe('active');
  });

  it('drops operator injection and sensitive fields', () => {
    const filter = build({ $where: '1', password: 'x', name: 'ok' }).filter().query.getFilter();
    expect(filter).not.toHaveProperty('$where');
    expect(filter).not.toHaveProperty('password');
    expect(filter.name).toBe('ok');
  });

  it('ignores reserved params', () => {
    const filter = build({ page: '2', sort: 'name', limit: '5' }).filter().query.getFilter();
    expect(filter).toEqual({});
  });
});
