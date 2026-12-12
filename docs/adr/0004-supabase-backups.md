# 4. The Supabase database is backed up weekly to Backblaze B2 from GitHub Actions

Status: accepted

## Context

Supabase's free plan has no backups. The workflow is adapted from liulewis/supabase-free-backup-lite, which targets Cloudflare R2.

## Decision

- `.github/workflows/supabase-backup.yml` runs `scripts/backup-supabase.sh` on Sundays at 03:42 UTC and on demand. Dumps land at `supabase-backups/site/<date>/` in B2, through B2's S3 compatible API.
- Weekly, because each dump counts against Supabase Free's 5 GB a month egress cap.
- The dump covers the database, `auth.users` included. Storage files are not backed up.
- The job installs `postgresql-client-17` from PostgreSQL's apt repo. Ubuntu's repos stop at 16, which cannot dump a PostgreSQL 17 server.
- AWS CLI v2 comes preinstalled on the runner. Ubuntu 24.04 dropped the `awscli` package, so the job asserts `aws --version`.
- The script sets the AWS checksum options to `when_required`. Recent AWS CLIs add CRC checksum headers to every upload, and Backblaze recommends sending them only when required.

## Setup

1. GitHub disables scheduled workflows in a public repo after 60 days without activity. Re-enable from the Actions tab.
2. In B2, create a private bucket, then an application key limited to that bucket with read and write access. Note the bucket's endpoint, for example `s3.us-west-004.backblazeb2.com`.
3. Copy the Supabase project's session pooler string: port 5432, host `aws-0-<region>.pooler.supabase.com`. Port 6543 and `db.<ref>` do not work.
4. Add repo secrets: `B2_ENDPOINT` (with `https://`), `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET`, `SUPABASE_DB_URL`.
5. Run Actions, then Supabase Backup (B2), then Run workflow. Check the bucket.
