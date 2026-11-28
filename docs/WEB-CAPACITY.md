# Web App capacity policy — 1.5.35

- Production: GitHub Pages only. Defer separate backup website (Cloudflare Pages or other hosting) until the owner explicitly requests it. Existing primary/backup Cloudflare Workers remain unchanged.
- The deploy job measures all regular files in the fully staged _site directory, including the generated reader/site-capacity.json itself. It runs after public configuration is assembled and before uploading the deployment artifact.
- Use a conservative decimal 1 GB = 1,000,000,000 bytes. At 50%, 80%, and 90% emit warnings in GitHub Actions; at or above 100% fail before upload. Do not delete data or the last successful website.
- The report describes the deployed static payload, not compressed artifact size, bandwidth, repository history, Drive storage, local browser storage, or remote assets. GitHub Actions shows failed build measurements; the Web dashboard only shows the report of the deployed site. If the report is unavailable, do not invent a measurement.
- Web: Tài Khoản Gấu → Trung Tâm Bảo Mật → Dung Lượng Website. Reports are public, contain no personal data, and are not stored in the PWA cache.
- Keep APK-first dynamic data administration as documented in WEB-APK-SYNC.md. The remaining Worker/pin setup for shared catalog synchronization is separate; do not alter the running Workers, APK, dictionaries, or translation engine in this upgrade.
