#!/usr/bin/env bash
# Starts an empty PostgreSQL 18 container for one job, reachable only from the runner, and waits until it answers.
# PGPASSWORD (set by the workflow, random for every job) becomes the administrator's password.
set -euo pipefail
: "${PGPASSWORD:?PGPASSWORD is not set}"
docker rm -f qa-postgres >/dev/null 2>&1 || true
docker run -d --name qa-postgres -p 127.0.0.1:5432:5432 -e POSTGRES_PASSWORD="$PGPASSWORD" postgres:18 >/dev/null
for _ in $(seq 1 30); do
  # A query over TCP: the image's first temporary server listens only on its socket.
  if psql -h localhost -p 5432 -U postgres -d postgres -w -X -q -c 'select 1' >/dev/null 2>&1; then
    echo "PostgreSQL is ready"
    exit 0
  fi
  sleep 2
done
docker logs qa-postgres | tail -20
exit 1
