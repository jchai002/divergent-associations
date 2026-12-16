# Security and publication

Report vulnerabilities privately to the repository maintainers. Do not include secrets or personal data in public issues.

## Historical credential review

Before the history reset, Gitleaks scanned all locally available Git refs (589 scanned commits, approximately 422 MB of changes). Its two generic-key alerts matched Django migration dependency identifiers, not confirmed credentials. `.gitleaks.toml` suppresses only that exact tuple format in migration files. A separate targeted inspection of historical source blobs confirmed credentials that the automated scanner missed:

| Credential type | Historical location | Example affected commit |
| --- | --- | --- |
| Django signing key | `backend_btb/backend_btb/settings.py` | `69094ad` (2024-11-03) |
| SMTP username/password | `backend_btb/backend_btb/settings.py` | `061cc52` (2025-01-03) |
| Startup admin password | `backend_btb/entrypoint.sh` | `615b9aa` (2024-11-30) |

Secret values are intentionally omitted. This inspection covers local branches, tags, and fetched remote refs; it cannot establish whether copies exist on a hosting service, other computers, forks, logs, or backups. No remote credentials were tested or revoked.

The previous Git metadata, local environment, original SQLite database, teaching PDFs, and generated packages were moved to `.private-release/` for local recovery. That directory is ignored and must never be published. The new Git repository starts from the cleaned source, with no old remote refs or tags.

Rotate/revoke historical SMTP credentials and any still-used signing keys or admin passwords at their providers. A fresh Git repository does not revoke credentials or remove copies from an existing remote repository. Publish to a new empty repository; do not reuse or push the recovery history. Private CSV datasets are excluded from the repository and backend Docker build context. Do not publish local datasets or databases. Confirm redistribution rights for other assets before publication.

## Configuration

Use `.env.example` to create a private `.env`. Generate a unique `SECRET_KEY`; there is no fallback signing key, startup admin account, or embedded SMTP password. Local email defaults to the console backend. Frontend `NEXT_PUBLIC_*` settings are public and must never contain credentials.

Student passwords are chosen at entry. Signup verifies existing credentials before granting tokens and does not overwrite an existing password. Token login authenticates every request rather than trusting a username-only cache. These focused corrections do not constitute a comprehensive application security audit.

## Dependency audit

The frontend framework and Plotly were upgraded, nonbreaking dependency fixes were applied, and PostCSS was updated through a version override. The final production dependency audit has no high or critical findings; two moderate advisories remain in ECharts and i18next. Their major-version upgrades are deferred. Re-run `npm audit --omit=dev` when preparing a release.

## Clean baseline verification

The cleaned source passed a Gitleaks staged-file scan with zero findings after the narrowly scoped migration-identifier exclusion. Private CSVs are kept only in ignored local storage, and the public Git history was recreated after removing them. Local verification passed Django checks, the fresh SQLite migration chain, five backend regression tests, TypeScript checking, a Next.js build, and HTTP smoke checks for the frontend and English/Chinese machine-data API. Live external grading and AWS integrations were not exercised.
