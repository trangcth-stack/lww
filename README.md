# LWW — Legal Workflow Web

Internal tool for Apero Legal team. Manages task intake (LF410), assignment rules (ARL), weekly reports, and escalation workflows.

## Quick Start (local dev)

**Requirements:** Python 3.10+, Node.js 20+

### Backend

```bash
cd legal-workflow-be
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # edit as needed
uvicorn src.app:create_app --factory --host 0.0.0.0 --port 8001 --reload
```

Backend runs at `http://localhost:8001`.  
API docs: `http://localhost:8001/api/docs`

### Frontend

```bash
cd legal-workflow-fe
npm install
# .env.local already points to localhost:8000 (or 8001)
npm run dev
```

Frontend runs at `http://localhost:5173`.

### Or use Docker Compose (both services at once)

```bash
docker-compose up --build
# FE: http://localhost:8083   BE: http://localhost:8001
```

## Running Tests

### Backend

```bash
cd legal-workflow-be
source venv/bin/activate
pytest                     # all 100+ tests
pytest tests/test_lf410_api.py -v   # specific module
```

### Frontend

```bash
cd legal-workflow-fe
npm run test               # vitest run (CI mode)
npm run test:watch         # vitest watch (dev mode)
npm run typecheck          # TypeScript check
```

## Project Structure

```
lww/
├── legal-workflow-be/     # FastAPI + SQLite (dev) / PostgreSQL (prod)
│   ├── src/
│   │   ├── modules/legal/ # LF410 core: ingest, assign, review, reports
│   │   ├── modules/arl/   # Assignment Rules (32 rules, ARL CRUD)
│   │   ├── modules/vgt/   # Voi Tổng quarterly alignment
│   │   └── config/        # Settings, DB schema, auth
│   └── tests/             # 63 test files, 100+ test cases
└── legal-workflow-fe/     # React 18 + Vite + Tailwind + Shadcn
    └── src/
        ├── pages/legal/   # NOWA200, DailyReview, WeeklyReport, ARL, VoiTong
        ├── api/legalApi.ts # All API calls + BE→FE normalization
        └── types/lf410.ts # TypeScript types for all LF410 entities
```

## Key URLs (local)

| Service | URL | Notes |
|---------|-----|-------|
| Frontend | http://localhost:5173 | |
| Backend API | http://localhost:8001 | or 8000 in dev |
| API Docs (Swagger) | http://localhost:8001/api/docs | auto-generated |
| Production | https://lww.mikai.tech | |

## Dev Login

Login with `tiepta@apero.vn` (PO account) or `trungnv@apero.vn` (COO account). Credentials in `vault.md`.

## Migrations

Schema changes live in `legal-workflow-be/src/migrations/`. Run them manually on the target DB:

```bash
sqlite3 legal.db < src/migrations/add_vgt_fields.sql
```

No migration runner — changes are additive (nullable columns only).

## References

- Architecture Pack: `legal-workflow-be/architecturepack_Legal_LF410.md`
- Project context: `CLAUDE.md` (at repo root or in this README's parent)
