#!/usr/bin/env bash
# ==============================================================================
# Nostalgia Web Portal Deployment Script
# Builds portal/dist/ (syncing canonical ../data/*.json) and deploys to shared
# hosting at https://preview.gadgetwrangler.com/Nostalgia/
#
# Supports three protocols via DEPLOY_PROTOCOL:
#   - ftps (default, port 21) : Explicit TLS FTP via lftp (standard cPanel hosts)
#   - sftp (port 22)          : SFTP via lftp (password or SSH key)
#   - ssh  (port 22)          : rsync over SSH (requires DEPLOY_SSH_KEY)
#
# Usage:
#   ./scripts/deploy-portal.sh                # build + deploy
#   ./scripts/deploy-portal.sh --skip-build   # deploy existing portal/dist/
#   ./scripts/deploy-portal.sh --dry-run      # build + preview changes only
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
PORTAL_DIR="${REPO_ROOT}/portal"
DIST_DIR="${PORTAL_DIR}/dist"

SKIP_BUILD=false
DRY_RUN=false

for arg in "$@"; do
  case "$arg" in
    --skip-build) SKIP_BUILD=true ;;
    --dry-run)    DRY_RUN=true ;;
    -h|--help)
      sed -n '2,18p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

# Load optional local .env.deploy when running outside GitHub Actions
if [[ -f "${REPO_ROOT}/.env.deploy" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${REPO_ROOT}/.env.deploy"
  set +a
fi

DEPLOY_PROTOCOL="${DEPLOY_PROTOCOL:-ftps}"
DEPLOY_HOST="${DEPLOY_HOST:-}"
DEPLOY_USER="${DEPLOY_USER:-}"
DEPLOY_PASSWORD="${DEPLOY_PASSWORD:-}"
DEPLOY_SSH_KEY="${DEPLOY_SSH_KEY:-}"
DEPLOY_REMOTE_DIR="${DEPLOY_REMOTE_DIR:-}"
DEPLOY_ALLOW_SELF_SIGNED_CERT="${DEPLOY_ALLOW_SELF_SIGNED_CERT:-false}"

if [[ -z "${DEPLOY_PORT:-}" ]]; then
  if [[ "${DEPLOY_PROTOCOL}" == "ftps" || "${DEPLOY_PROTOCOL}" == "ftp" ]]; then
    DEPLOY_PORT="21"
  else
    DEPLOY_PORT="22"
  fi
fi

# 1. Validate required configuration & prevent dangerous root wipes
if [[ -z "${DEPLOY_HOST}" || -z "${DEPLOY_USER}" || -z "${DEPLOY_REMOTE_DIR}" ]]; then
  echo "ERROR: Missing required deployment variables." >&2
  echo "Required: DEPLOY_HOST, DEPLOY_USER, DEPLOY_REMOTE_DIR, and DEPLOY_PASSWORD (or DEPLOY_SSH_KEY)." >&2
  exit 1
fi

if [[ "${DEPLOY_REMOTE_DIR}" == "/" || "${DEPLOY_REMOTE_DIR}" == "." ]]; then
  echo "ERROR: DEPLOY_REMOTE_DIR cannot be '/' or '.' because mirror uses --delete." >&2
  exit 1
fi

if [[ "${DEPLOY_PROTOCOL}" == "ssh" && -z "${DEPLOY_SSH_KEY}" ]]; then
  echo "ERROR: DEPLOY_PROTOCOL=ssh requires DEPLOY_SSH_KEY." >&2
  exit 1
fi

if [[ "${DEPLOY_PROTOCOL}" != "ssh" && -z "${DEPLOY_PASSWORD}" && -z "${DEPLOY_SSH_KEY}" ]]; then
  echo "ERROR: Provide DEPLOY_PASSWORD (for ftps/ftp/sftp) or DEPLOY_SSH_KEY (for sftp/ssh)." >&2
  exit 1
fi

# 2. Build production bundle (runs scripts/sync-data.mjs automatically via prebuild)
if [[ "${SKIP_BUILD}" == "false" ]]; then
  echo "==> Building Nostalgia portal (base: /Nostalgia/)..."
  npm ci --prefix "${PORTAL_DIR}"
  npm run build --prefix "${PORTAL_DIR}"
fi

# 3. Verify critical artifacts exist before touching remote hosting
REQUIRED_FILES=(
  "${DIST_DIR}/index.html"
  "${DIST_DIR}/data/ww2_vehicles_and_aircraft.json"
  "${DIST_DIR}/data/ww2_infantry_and_support_units.json"
  "${DIST_DIR}/data/ww2_naval_units.json"
  "${DIST_DIR}/data/ww2_campaigns_and_battles.json"
  "${DIST_DIR}/data/ww2_game_mechanics.json"
  "${DIST_DIR}/data/ww2_upgrade_paths.json"
)
for f in "${REQUIRED_FILES[@]}"; do
  if [[ ! -s "$f" ]]; then
    echo "ERROR: Expected build artifact missing or empty: $f" >&2
    exit 1
  fi
done

echo "==> Verified portal/dist/ bundle and all 6 canonical WWII JSON datasets."

# 4. Prepare temporary SSH key file if provided
TMP_KEY=""
cleanup() {
  if [[ -n "${TMP_KEY}" && -f "${TMP_KEY}" ]]; then
    rm -f "${TMP_KEY}"
  fi
}
trap cleanup EXIT

if [[ -n "${DEPLOY_SSH_KEY}" ]]; then
  TMP_KEY="$(mktemp)"
  chmod 600 "${TMP_KEY}"
  printf '%s\n' "${DEPLOY_SSH_KEY}" > "${TMP_KEY}"
fi

# 5. Deploy using selected protocol
case "${DEPLOY_PROTOCOL}" in
  ssh)
    command -v rsync >/dev/null 2>&1 || { echo "ERROR: rsync is required for DEPLOY_PROTOCOL=ssh" >&2; exit 1; }
    RSYNC_FLAGS=(-avz --delete --checksum)
    if [[ "${DRY_RUN}" == "true" ]]; then
      RSYNC_FLAGS+=(--dry-run)
    fi
    SSH_CMD="ssh -p ${DEPLOY_PORT} -i ${TMP_KEY} -o StrictHostKeyChecking=accept-new"
    echo "==> Deploying via rsync over SSH to ${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_REMOTE_DIR}..."
    ssh -p "${DEPLOY_PORT}" -i "${TMP_KEY}" -o StrictHostKeyChecking=accept-new \
      "${DEPLOY_USER}@${DEPLOY_HOST}" "mkdir -p '${DEPLOY_REMOTE_DIR}'"
    rsync "${RSYNC_FLAGS[@]}" -e "${SSH_CMD}" "${DIST_DIR}/" "${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_REMOTE_DIR%/}/"
    ;;

  sftp|ftps|ftp)
    command -v lftp >/dev/null 2>&1 || { echo "ERROR: lftp is required for DEPLOY_PROTOCOL=${DEPLOY_PROTOCOL}" >&2; exit 1; }
    # Use single-connection sequential transfer (--parallel=1 + connection-limit 1)
    # because shared-hosting FTP/FTPS servers frequently reject burst parallel logins.
    MIRROR_FLAGS="--reverse --delete --verbose --parallel=1 --overwrite"
    if [[ "${DRY_RUN}" == "true" ]]; then
      MIRROR_FLAGS="${MIRROR_FLAGS} --dry-run"
    fi

    SSL_VERIFY="yes"
    if [[ "${DEPLOY_ALLOW_SELF_SIGNED_CERT}" == "true" ]]; then
      SSL_VERIFY="no"
    fi

    echo "==> Deploying via ${DEPLOY_PROTOCOL^^} (port ${DEPLOY_PORT}) to ${DEPLOY_HOST}:${DEPLOY_REMOTE_DIR}..."

    if [[ "${DEPLOY_PROTOCOL}" == "ftps" ]]; then
      lftp -u "${DEPLOY_USER},${DEPLOY_PASSWORD}" -p "${DEPLOY_PORT}" "${DEPLOY_HOST}" <<EOF
set cmd:fail-exit yes
set net:connection-limit 1
set net:max-retries 3
set net:timeout 25
set ftp:passive-mode true
set ftp:ssl-allow true
set ftp:ssl-force true
set ftp:ssl-protect-data true
set ssl:verify-certificate ${SSL_VERIFY}
ls . >/dev/null
mkdir -p -f "${DEPLOY_REMOTE_DIR}"
mirror ${MIRROR_FLAGS} "${DIST_DIR}" "${DEPLOY_REMOTE_DIR}"
bye
EOF
    elif [[ "${DEPLOY_PROTOCOL}" == "ftp" ]]; then
      echo "WARNING: Using unencrypted plain FTP (DEPLOY_PROTOCOL=ftp). Prefer sftp or ssh if your host supports it."
      lftp -u "${DEPLOY_USER},${DEPLOY_PASSWORD}" -p "${DEPLOY_PORT}" "${DEPLOY_HOST}" <<EOF
set cmd:fail-exit yes
set net:connection-limit 1
set net:max-retries 3
set net:timeout 25
set ftp:passive-mode true
set ftp:ssl-allow false
ls . >/dev/null
mkdir -p -f "${DEPLOY_REMOTE_DIR}"
mirror ${MIRROR_FLAGS} "${DIST_DIR}" "${DEPLOY_REMOTE_DIR}"
bye
EOF
    else
      if [[ -n "${TMP_KEY}" ]]; then
        lftp -u "${DEPLOY_USER}," "sftp://${DEPLOY_HOST}:${DEPLOY_PORT}" <<EOF
set cmd:fail-exit yes
set net:connection-limit 1
set sftp:connect-program "ssh -a -x -i ${TMP_KEY} -o StrictHostKeyChecking=accept-new"
set net:max-retries 3
set net:timeout 25
ls . >/dev/null
mkdir -p -f "${DEPLOY_REMOTE_DIR}"
mirror ${MIRROR_FLAGS} "${DIST_DIR}" "${DEPLOY_REMOTE_DIR}"
bye
EOF
      else
        lftp -u "${DEPLOY_USER},${DEPLOY_PASSWORD}" "sftp://${DEPLOY_HOST}:${DEPLOY_PORT}" <<EOF
set cmd:fail-exit yes
set net:connection-limit 1
set sftp:auto-confirm yes
set net:max-retries 3
set net:timeout 25
ls . >/dev/null
mkdir -p -f "${DEPLOY_REMOTE_DIR}"
mirror ${MIRROR_FLAGS} "${DIST_DIR}" "${DEPLOY_REMOTE_DIR}"
bye
EOF
      fi
    fi
    ;;

  *)
    echo "ERROR: Unsupported DEPLOY_PROTOCOL '${DEPLOY_PROTOCOL}'. Use 'ftps', 'ftp', 'sftp', or 'ssh'." >&2
    exit 1
    ;;
esac

echo "==> Deployment complete! Verify live at: https://preview.gadgetwrangler.com/Nostalgia/"
