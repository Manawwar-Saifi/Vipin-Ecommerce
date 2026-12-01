# Database Backup & Restore — Harsh-Comm

This document describes backup and recovery procedures for the MongoDB database used by Harsh-Comm.

## 1. Backup Strategy

| Component | Method | Frequency | Retention |
|-----------|--------|-----------|-----------|
| MongoDB (Atlas) | Atlas Cloud Backup / Continuous Backup | Continuous (30-day retention) | 30 days |
| MongoDB (self-hosted) | `mongodump` | Daily (cron) | 7 days |
| Application secrets | `.env` + secret manager | On change | Indefinite |
| Uploaded media | Cloudinary (external) | N/A (managed by Cloudinary) | N/A |

## 2. MongoDB Atlas (Recommended for Production)

If using MongoDB Atlas:

### Automated Backups
- Enable **Continuous Cloud Backup** in Atlas (point-in-time recovery up to 30 days)
- Configure **snapshot schedule**: daily, weekly, monthly
- Set up **backup policy** with retention matching your compliance needs

### Manual Snapshot
1. Go to Atlas → **Clusters** → **Backup**
2. Click **Create On-Demand Snapshot**
3. Provide retention period and description
4. Download or restore from the snapshot

### Restore from Atlas
1. Atlas → **Clusters** → **Backup** → **Recovery History**
2. Select snapshot → **Restore**
3. Choose target cluster (same or new)
4. Monitor restore progress

## 3. Self-Hosted MongoDB (mongodump/mongorestore)

### Create a Backup Script

Create `scripts/backup.sh`:

```bash
#!/bin/bash
set -e

BACKUP_DIR="./backups/$(date +%Y%m%d_%H%M%S)"
MONGO_URI="${MONGO_URI:-mongodb://localhost:27017/harsh-comm}"

mkdir -p "$BACKUP_DIR"

mongodump --uri="$MONGO_URI" --out="$BACKUP_DIR"

# Compress
tar -czf "$BACKUP_DIR.tar.gz" -C "$(dirname "$BACKUP_DIR")" "$(basename "$BACKUP_DIR")"
rm -rf "$BACKUP_DIR"

echo "Backup created: $BACKUP_DIR.tar.gz"

# Optional: upload to cloud storage (S3, GCS, etc.)
# aws s3 cp "$BACKUP_DIR.tar.gz" s3://your-backup-bucket/
```

Add to crontab for daily backups at 2 AM:
```
0 2 * * * /path/to/scripts/backup.sh >> /var/log/mongo-backup.log 2>&1
```

### Restore from Backup

```bash
# Extract
tar -xzf backup_20260101_020000.tar.gz

# Restore
mongorestore --uri="mongodb://localhost:27017/harsh-comm" ./backups/20260101_020000/harsh-comm
```

## 4. Point-in-Time Recovery (Atlas)

Atlas Continuous Backup allows restoring to any point within the retention window:

1. Atlas → **Clusters** → **Backup** → **Recovery History**
2. Click **Point-in-Time Restore**
3. Select date/time (within oplog retention)
4. Choose target cluster
5. Initiate restore

## 5. Application-Level Data Export

For regulatory compliance or data portability, use the Reports module:

```
POST /api/v1/reports/generate
{
  "type": "orders",
  "format": "csv",
  "filters": { "startDate": "2026-01-01", "endDate": "2026-01-31" }
}
```

Available export types: `orders`, `products`, `customers`, `coupons`, `inventory`

## 6. Disaster Recovery Checklist

- [ ] MongoDB Atlas Continuous Backup enabled
- [ ] Backup retention policy defined (minimum 30 days)
- [ ] Restore tested at least quarterly
- [ ] Backup credentials stored securely (not in repo)
- [ ] `.env` secrets backed up separately from code
- [ ] RTO (Recovery Time Objective) defined (e.g., 4 hours)
- [ ] RPO (Recovery Point Objective) defined (e.g., 1 hour)
- [ ] On-call team notified on backup failures

## 7. Testing Restores

Schedule quarterly restore drills:

1. Export a production backup to staging
2. Restore to a temporary MongoDB instance
3. Run the application against the restored data
4. Verify: auth, orders, products, integrations all work
5. Document any issues and update procedures

## 8. Secrets Backup

Application secrets (`JWT_ACCESS_SECRET`, `INTEGRATIONS_ENCRYPTION_KEY`, payment keys, etc.) are **not** stored in the database — they live in `.env` or your deployment platform's secret manager.

- Back up `.env` files to a secure password manager
- Rotate encryption keys following the procedure in `README.md`
- Never commit secrets to version control (see `.gitignore`)
