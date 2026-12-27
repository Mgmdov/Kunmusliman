# KunMusliman Android 1.1 standalone implementation plan

**Goal:** Keep the existing app UI and data inside the APK, independent of the web host, retaining package ID and same release signing key for upgrades.
**Architecture:** Bundle only public frontend files from the current site; use native interception of the existing HTTPS origin and return missing local routes as 404, never fall back to website for app-owned assets. Network APIs remain external; service-worker cache migration retains localStorage/IndexedDB/account data; no real user data accessed in tests.
**Tests:** Validate manifest references and SHA, reject path traversal/unknown path and non-GET requests, verify 604 pages/6236 ayahs, build and test Android 1.1, run fresh offline UI on emulator with guest and tabs; verify update package and same certificate before delivering APK. No production release without verified result.
- [ ] Package exact public assets and exclude backend, test, source/private records.
- [ ] Implement local asset routing and service worker override; keep native notification/geo bridge.
- [ ] Compile/test and verify source bundle and Android version; exercise offline cold-start.
- [ ] Sign locally with existing protected owner key and verify; keep current RuStore version untouched.
