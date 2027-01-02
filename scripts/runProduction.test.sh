#!/usr/bin/env bash
set -euo pipefail

script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
run_script=${RUN_PRODUCTION_SCRIPT:-"$script_dir/runProduction.sh"}
test_root=$(mktemp -d)
trap 'rm -rf "$test_root"' EXIT
fake_bin="$test_root/fake-bin"
work_dir="$test_root/work"
trace_file="$test_root/trace.log"
mkdir -p "$fake_bin" "$work_dir"

cat > "$fake_bin/git" <<'FAKE_GIT'
#!/usr/bin/env bash
set -eu
if [ "$1" = "-c" ]; then
    shift 2
fi
if [ "$1" != "clone" ]; then
    echo "unexpected git invocation" >&2
    exit 2
fi
shift
repo_url=$1
destination=$2
mkdir -p "$destination/.git"
printf '[remote "origin"]\n\turl = %s\n' "$repo_url" > "$destination/.git/config"
if [ -n "${GIT_ASKPASS:-}" ]; then
    username=$("$GIT_ASKPASS" "Username for 'https://github.com':")
    password=$("$GIT_ASKPASS" "Password for 'https://github.com':")
    [ "$username" = "$GITHUB_CREDENTIALS_REPO_USER" ]
    [ "$password" = "$GITHUB_CREDENTIALS_REPO_PAT" ]
    : > "$TEST_ASKPASS_OK"
fi
FAKE_GIT

cat > "$fake_bin/transcrypt" <<'FAKE_TRANSCRYPT'
#!/usr/bin/env bash
set -eu
[ "$1" = "-c" ]
[ "$2" = "aes-256-cbc" ]
[ "$3" = "-p" ]
[ "$4" = "$TRANSCRYPT_SECRET" ]
[ "$5" = "-y" ]
: > "$TEST_TRANSCRYPT_OK"
FAKE_TRANSCRYPT

cat > "$fake_bin/npm" <<'FAKE_NPM'
#!/usr/bin/env bash
exit 0
FAKE_NPM
chmod 700 "$fake_bin/git" "$fake_bin/transcrypt" "$fake_bin/npm"

export PATH="$fake_bin:$PATH"
export GITHUB_CREDENTIALS_REPO_USER='synthetic-user'
export GITHUB_CREDENTIALS_REPO_PAT='synthetic-pat-never-log-this'
export GITHUB_CREDENTIALS_REPO_NAME='synthetic-credentials'
export TRANSCRYPT_SECRET='synthetic-transcrypt-secret-never-log-this'
export SETTINGS_FILE_NAME='settings-test.json'
export TEST_ASKPASS_OK="$test_root/askpass-ok"
export TEST_TRANSCRYPT_OK="$test_root/transcrypt-ok"

(cd "$work_dir" && bash "$run_script") > "$trace_file" 2>&1

if grep -F "$GITHUB_CREDENTIALS_REPO_PAT" "$trace_file" >/dev/null; then
    echo "PAT appeared in production script output" >&2
    exit 1
fi
if grep -F "$TRANSCRYPT_SECRET" "$trace_file" >/dev/null; then
    echo "Transcrypt secret appeared in production script output" >&2
    exit 1
fi
if grep -F "$GITHUB_CREDENTIALS_REPO_PAT" "$work_dir/Credentials/.git/config" >/dev/null; then
    echo "PAT was stored in the credentials repo remote URL" >&2
    exit 1
fi
grep -F "url = https://github.com/${GITHUB_CREDENTIALS_REPO_NAME}.git" "$work_dir/Credentials/.git/config" >/dev/null
test -f "$TEST_ASKPASS_OK"
test -f "$TEST_TRANSCRYPT_OK"
echo "runProduction secret redaction regression passed"
