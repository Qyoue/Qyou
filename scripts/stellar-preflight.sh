#!/usr/bin/env bash
# stellar-preflight.sh — Pre-launch security checklist for the Stellar integration.
# Run via: pnpm stellar:preflight
# CI runs this on release branches before any mainnet deployment.
set -euo pipefail

ERRORS=0

fail() { echo "  ✗ $*" >&2; ERRORS=$((ERRORS + 1)); }
pass() { echo "  ✓ $*"; }
section() { echo; echo "── $* ──"; }

section "Secrets"
[ -n "${STELLAR_SECRET_KEY:-}" ]       && pass "STELLAR_SECRET_KEY set"       || fail "STELLAR_SECRET_KEY not set"
[ -n "${STELLAR_DISTRIBUTOR_KEY:-}" ]  && pass "STELLAR_DISTRIBUTOR_KEY set"  || fail "STELLAR_DISTRIBUTOR_KEY not set"
[ -n "${STELLAR_NETWORK:-}" ]          && pass "STELLAR_NETWORK set"           || fail "STELLAR_NETWORK not set"

section "Kill switch"
[ "${STELLAR_REWARDS_ENABLED:-false}" = "true" ] \
  && pass "Rewards enabled (STELLAR_REWARDS_ENABLED=true)" \
  || pass "Rewards disabled (kill switch active)"

section "Network policy"
NETWORK="${STELLAR_NETWORK:-}"
if [ "${CI_RELEASE_BRANCH:-false}" = "true" ]; then
  [ "$NETWORK" = "mainnet" ] && pass "Mainnet deployment on release branch" \
    || fail "Release branch must target mainnet (got: $NETWORK)"
else
  [ "$NETWORK" = "testnet" ] && pass "Testnet deployment on non-release branch" \
    || fail "Non-release branches must target testnet (got: $NETWORK)"
fi

section "Contract hash"
if [ -n "${STELLAR_CONTRACT_WASM_HASH:-}" ]; then
  pass "STELLAR_CONTRACT_WASM_HASH set: ${STELLAR_CONTRACT_WASM_HASH}"
else
  fail "STELLAR_CONTRACT_WASM_HASH not set — cannot verify deployed contract"
fi

echo
if [ "$ERRORS" -gt 0 ]; then
  echo "Preflight FAILED — $ERRORS check(s) did not pass." >&2
  exit 1
fi
echo "Preflight PASSED — all checks OK."
