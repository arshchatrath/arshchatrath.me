# jQuery 3.3.1: 3 known flaws, 1 used in real attacks

jquery 3.3.1 is loaded on lab.arshchatrath.me. Upgrade to 3.5.0 or later to close CVE-2020-11023, CVE-2020-11022, CVE-2019-11358.

## Affected
- [ ] `lab`

## Suggested changes
- [ ] Upgrade the library to the fixed version named above, then rebuild and redeploy.
- [ ] Pin the version so a stale copy does not come back on the next build.
- [ ] If it loads from a CDN, add a Subresource Integrity (SRI) hash so a tampered copy cannot run.
- [ ] Rescan to confirm the flaw is gone.

_Raised by Drishti from alert 11 at 2026-12-22T06:58:26Z. Review before merging; Drishti never merges._
