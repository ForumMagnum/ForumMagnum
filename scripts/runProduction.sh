#!/bin/bash
echo "Running Production Site"

# Not setting bash strict flags because set -u makes the script abort if some
# variables are undefined, but those variables are optional.
set -ex

# lw-look here: you must define GITHUB_CREDENTIALS_REPO_USER in your AWS EBS config
echo "Cloning credentials repo"
rm -rf Credentials/

# Keep credentials out of xtrace output and avoid storing them in the remote URL.
set +x
credential_askpass=$(mktemp)
trap 'rm -f "$credential_askpass"' EXIT
cat > "$credential_askpass" <<'ASKPASS'
#!/bin/sh
case "$1" in
    *Username*) printf '%s\n' "$GITHUB_CREDENTIALS_REPO_USER" ;;
    *Password*) printf '%s\n' "$GITHUB_CREDENTIALS_REPO_PAT" ;;
    *) exit 1 ;;
esac
ASKPASS
chmod 700 "$credential_askpass"
GIT_ASKPASS="$credential_askpass" GIT_TERMINAL_PROMPT=0 git -c credential.helper= clone "https://github.com/${GITHUB_CREDENTIALS_REPO_NAME}.git" Credentials
rm -f "$credential_askpass"

# Decrypt credentials if encrypted
if [ -n "$TRANSCRYPT_SECRET" ]; then
    echo "Using transcrypt to decrypt credentials"
    cd Credentials
    transcrypt -c aes-256-cbc -p "$TRANSCRYPT_SECRET" -y
    cd ..
else
    echo "Not using transcrypt"
fi
set -x

export NODE_OPTIONS="--max_old_space_size=2560 --heapsnapshot-signal=SIGUSR2"
npm run build -- -run --settings ./Credentials/$SETTINGS_FILE_NAME --production
