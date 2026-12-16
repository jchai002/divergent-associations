# Divergent Associations

Divergent Associations (DA) is a Django and Next.js application for classroom creativity exercises, comparing individual, team, and human–AI word associations. The interface supports English and Chinese.

## Run locally

Use Python 3.12 and Node.js 22. SQLite is the default; no database server or email account is needed.

```sh
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r backend_da/requirements.txt
cp .env.example .env
python -c "import secrets; from pathlib import Path; p=Path('.env'); p.write_text(p.read_text().replace('SECRET_KEY=\n', 'SECRET_KEY=' + secrets.token_urlsafe(50) + '\n'))"
python backend_da/manage.py migrate
python backend_da/manage.py runserver
```

In another terminal:

```sh
cd frontend_da
npm ci --legacy-peer-deps
npm run dev
```

Open <http://localhost:3001>. If port 8000 is occupied, run `python backend_da/manage.py runserver 8001` and set `NEXT_PUBLIC_DA_API_BASE_URL=http://localhost:8001/api` in the root `.env` before starting the frontend. Create an instructor at `/instructor/create`, then share the class invite code with students. Students choose a password on their first visit and use the same password when returning. Password reset emails appear in the backend console. Create an optional admin with `python backend_da/manage.py createsuperuser`; startup never creates a default account.

For Docker, create `.env` with a generated `SECRET_KEY`, then run `docker compose up --build`. Both services bind only to the local computer. The SQLite database lives in `backend_da/db.sqlite3`.

## Machine data and external integrations

Machine-response datasets are private and are not included in this repository or its Git history. CSV files are ignored by Git and excluded from backend Docker images. Local copies may be kept in `backend_da/csv/`; do not distribute them.

If you have authorized local copies named `machine_data_eng.csv` and `machine_data_chn.csv` in that directory, load a small selection with:

```sh
python backend_da/manage.py seed_eng --limit 100
python backend_da/manage.py seed_chn --limit 100
```

These commands replace the corresponding machine-data table. Omit `--limit` to load the full dataset. Word validation and exercise grading require a separately operated compatible scoring service: configure `RUGU_API_BASE_URL`, `RUGU_AUTHORIZATION_TOKEN`, `RUGU_CUSTOMER_ID`, and `LOCAL_API_BASE_URL` in `.env`. The callback URL must be reachable from that service. Local setup does not simulate scientific scores or include access to that service. Organization billing and AWS email processing are optional external integrations.

The `email/` directory contains sanitized email integration source. Teaching PDFs and generated Lambda packages are excluded. See its README for configuration.

To use MySQL, install `backend_da/requirements-mysql.txt`, set `DATABASE_ENGINE=mysql`, and supply the `DATABASE_*` variables. Native MySQL development libraries are needed to install its adapter.

## Checks

```sh
python backend_da/manage.py check
python backend_da/manage.py makemigrations --check --dry-run
python backend_da/manage.py test da_api
cd frontend_da
npx tsc --noEmit
npm run build
```

## Rename and release notes

Python packages and folders now use `backend_da`, `da_api`, and `frontend_da`. Frontend configuration uses `NEXT_PUBLIC_DA_API_BASE_URL`. API route paths remain under `/api/`. The Django app rename targets fresh databases: existing database tables and migration records are not automatically converted. Back up existing databases before using this version.

The code is distributed under the MIT license. Private datasets are excluded from the release. Verify redistribution rights for third-party assets before publication. See `SECURITY.md` for the credential history findings and required publication steps. This repository starts with fresh Git history. A private local recovery copy of the original history must not be published; previously exposed credentials still need rotation.
