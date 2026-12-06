#!/usr/bin/env bash
# backup-supabase.sh — weekly pg_dump of a Supabase database to Backblaze B2
# (through B2's S3-compatible API).
#
# Env vars:
#   SUPABASE_DB_URL   Session pooler connection string (port 5432)
#   B2_ENDPOINT       e.g. https://s3.us-west-004.backblazeb2.com
#                     (shown on the bucket's page in the B2 web UI)
#   B2_KEY_ID         Application key ID
#   B2_APPLICATION_KEY Application key (the secret)
#   B2_BUCKET         Bucket name
#   BACKUP_NAME       Optional prefix that separates projects (default: supabase)
set -euo pipefail

: "${SUPABASE_DB_URL:?is not set}"
: "${B2_ENDPOINT:?is not set}"
: "${B2_KEY_ID:?is not set}"
: "${B2_APPLICATION_KEY:?is not set}"
: "${B2_BUCKET:?is not set}"
NAME="${BACKUP_NAME:-supabase}"

WORKDIR="${RUNNER_TEMP:-/tmp}/supabase-backup-${NAME}"
mkdir -p "${WORKDIR}"
trap 'rm -rf "${WORKDIR}"' EXIT

DATE=$(date -u +%Y-%m-%d)
DUMP="${WORKDIR}/${NAME}-${DATE}.dump"
KEY="supabase-backups/${NAME}/${DATE}/${NAME}-${DATE}.dump"

# B2 region is the part of the endpoint after "s3." (e.g. us-west-004).
B2_REGION=$(echo "${B2_ENDPOINT}" | sed -E 's#^https?://s3\.([^.]+)\.backblazeb2\.com/?$#\1#')

export AWS_ACCESS_KEY_ID="${B2_KEY_ID}"
export AWS_SECRET_ACCESS_KEY="${B2_APPLICATION_KEY}"
export AWS_DEFAULT_REGION="${B2_REGION}"
# Recent AWS CLI versions add CRC checksum headers to every upload by
# default; Backblaze recommends sending them only when required.
export AWS_REQUEST_CHECKSUM_CALCULATION=when_required
export AWS_RESPONSE_CHECKSUM_VALIDATION=when_required

echo "Dumping ${NAME} (session pooler, port 5432)..."
pg_dump "${SUPABASE_DB_URL}" --format=custom --no-owner --file="${DUMP}"
echo "Dump size: $(numfmt --to=iec-i --suffix=B "$(stat -c%s "${DUMP}")")"

echo "Uploading to B2..."
aws s3 cp "${DUMP}" "s3://${B2_BUCKET}/${KEY}" --endpoint-url "${B2_ENDPOINT}"
echo "✅ Backup complete: s3://${B2_BUCKET}/${KEY}"
