#!/usr/bin/env bash
set -euo pipefail
umask 077

checksum=${1:?Provide the trusted SHA-256 checksum first}
shift
files=(node.cert "$@")

work=$(mktemp -d /dev/shm/cardano.XXXXXXXX)
trap 'rm -rf -- "$work"' EXIT
cp credentials.tar.gz.age "$work"
cd "$work"

actual=$(sha256sum credentials.tar.gz.age)
if [[ ${actual%% *} != "$checksum" ]]; then
  echo "Checksum mismatch for credentials.tar.gz.age" >&2
  exit 1
fi

# The caller opens both files. Only age needs access to the root-owned identity.
# shellcheck disable=SC2024
sudo age -d -i /root/.age/key.txt < credentials.tar.gz.age > bundle.tgz

for file in "${files[@]}"; do
  case "$file" in
    node.cert|vrf.skey|kes.skey) ;;
    *) echo "Unexpected credential: $file" >&2; exit 1 ;;
  esac
  target=/run/secrets/$file
  if [[ -L $target || ( -e $target && ! -f $target ) ]]; then
    echo "Refusing to replace a link or non-regular file: $target" >&2
    exit 1
  fi
  tar --no-recursion -xzOf bundle.tgz -- "$file" > "./$file"
  if [[ ! -s $file ]]; then
    echo "Empty or invalid credential: $file" >&2
    exit 1
  fi
done

sudo mkdir -p -m 711 /run/secrets
sudo install -o cardano -g cardano -m 400 "${files[@]}" /run/secrets/
sudo chmod 444 /run/secrets/node.cert
