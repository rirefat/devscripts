---
title: 'Database Backups, Point-in-Time Recovery (PITR), and DR Drills'
date: '2026-12-30'
parent: null
order: 9
author: 'Rafiul Refat'
category: 'databases'
section: 'Databases'
tags: ['databases', 'backups', 'pitr', 'postgresql', 'disaster-recovery', 'devops']
---

Protect production data from accidental DELETE statements and region outages with automated Point-in-Time Recovery (PITR), RPO/RTO targets, encrypted off-site backups, and restore drills.

## Why Replication Is NOT a Backup

A common—and catastrophic—mistake is assuming a standby read replica protects your data. When an engineer accidentally runs `DELETE FROM users;` without a `WHERE` clause on the primary database, streaming replication dutifully replays that exact `DELETE` onto every replica within **50 milliseconds**—wiping all copies simultaneously.

Only **immutable, versioned backups with Point-in-Time Recovery (PITR)** let you rewind the clock to the exact second *before* the mistake occurred.

## Defining RPO and RTO Targets

Every production system needs two explicit disaster-recovery numbers agreed on by engineering and business stakeholders:

| Metric | Question It Answers | Example Target |
| --- | --- | --- |
| **RPO (Recovery Point Objective)** | How much recent data can we afford to lose? | `<= 5 minutes` (or `< 1 minute` with continuous WAL archiving) |
| **RTO (Recovery Time Objective)** | How fast must the database be restored and serving traffic? | `<= 30 minutes` |

A nightly `pg_dump` cron job at 2:00 AM gives you a **24-hour RPO**—meaning an outage at 1:50 AM loses an entire day of customer orders.

## Logical Backups vs. Physical Backups & PITR

| Backup Type | Tooling | Pros | Cons |
| --- | --- | --- | --- |
| **Logical Dump** | `pg_dump` / `pg_restore` | Portable across Postgres versions & cloud providers; easy table-level restores | Slow to dump & restore on `> 100 GB` DBs; point-in-time snapshots only |
| **Physical Base Backup + WAL Archiving (PITR)** | `pgBackRest`, WAL-G, AWS RDS / Neon / Cloud SQL PITR | Restores to **any exact timestamp** (e.g., `14:32:08 UTC`); fast binary restore | Tied to matching major Postgres version and OS architecture |

### How PITR Works Under the Hood

1. Take a scheduled **full physical base backup** (daily or weekly) uploaded to encrypted object storage (`S3` / `GCS`) in a separate region/account.
2. Continuously stream every completed **Write-Ahead Log (WAL) segment** (every few seconds or 16 MB) to immutable object storage.
3. To recover from an accidental `DROP TABLE` at `14:32:10 UTC`, spin up a fresh instance from the latest base backup and configure `recovery_target_time = '2026-12-30 14:32:05+00'`. PostgreSQL replays WAL logs cleanly up to 5 seconds before the incident.

```bash
# Quick logical backup using compressed custom format (supports parallel restore)
pg_dump --format=custom --compress=9 --no-owner --file=backup_2026_12_30.dump "$DATABASE_URL"

# Parallel restore into a clean staging database for verification
pg_restore --jobs=4 --no-owner --dbname="$STAGING_DB_URL" backup_2026_12_30.dump
```

## The Golden Rule: An Untested Backup Does Not Exist

Countless teams discover during a real outage that their backup script stopped running 4 months ago, their KMS encryption key permissions broke, or the restore takes 9 hours instead of 30 minutes.

### Monthly Automated Restore Drill Checklist

1. **Automate a weekly/monthly restore** into an isolated ephemeral verification database.
2. **Run integrity smoke queries** (`SELECT COUNT(*) FROM orders`, schema version check, latest row timestamp) to confirm backup freshness and readability.
3. **Follow the 3-2-1-1 rule**: Keep copies in a **separate cloud region or isolated backup account** with Object Lock (WORM immutability) so ransomware or a compromised admin credential cannot delete both production and its backups.
4. **Encrypt backups at rest and in transit**, and alert immediately if a backup job misses its schedule or produces an unexpectedly small archive.
