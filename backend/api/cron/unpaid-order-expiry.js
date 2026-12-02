import connectDB from '../../src/config/db.js';
import { initIntegrations } from '../../src/integrations/index.js';
import { jobs } from '../../src/utils/cron.js';

export default async function handler(req, res) {
  const expected = process.env.CRON_SECRET;
  const got = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  // Fail closed: without CRON_SECRET configured, nobody may trigger the job
  if (!expected || got !== expected) {
    return res.status(401).json({ ok: false, message: 'Unauthorized' });
  }

  try {
    await connectDB();
    await initIntegrations();
    await jobs.unpaidOrderExpiry();
    res.status(200).json({ ok: true, ranAt: new Date().toISOString() });
  } catch (err) {
    console.error('[cron/unpaid-order-expiry] error:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
}
