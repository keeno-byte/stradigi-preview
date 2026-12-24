#!/bin/sh
# One lock, one batch: checks on test page + tmp-site index, then live-room stills of the index.
cd "$(dirname "$0")/../.." || exit 1
node proof/w5/checks.mjs http://127.0.0.1:8875 http://127.0.0.1:8876 || exit 1
node proof/w5/shoot.mjs http://127.0.0.1:8876/index.html idx "0,s1,s2,s4,s6,s3,s5"
