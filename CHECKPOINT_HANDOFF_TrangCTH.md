# CHECKPOINT_HANDOFF_TrangCTH — Trademark + PP/TOS Generator

**Người bàn giao:** TrangCTH (`TrangCTH@apero.vn`)
**Bàn giao cho:** DungTT1
**Ngày:** 2026-05-05
**Branch:** `feat/trademark-pp-tos-from-trangcth`
**Base commit:** `f139b2d` (origin/main)
**Backup tag (bản gốc):** `backup/trangcth-pre-reset` (`0a33f9ee`)

## Mục đích

Thêm 2 tính năng lên main hiện tại, **không ảnh hưởng đến LF4 đã có trên main**:
1. Trademark Check (proxy → agent-legal.coderhanoi.id.vn)
2. PP/TOS Generator (Privacy Policy & Terms of Service từ template)

## Bối cảnh — vì sao PR này được rebase lại

Branch gốc `handoff/trangcth-v1` được tách ra từ commit v9 (`5fcdcdd`) trước khi 32 commit LF4 được push lên main. Squash commit gốc (`3141ed4`) khi đem so với main hiện tại sẽ vô tình xóa 177 file LF4. Để tránh việc đó, em đã reset toàn bộ về `origin/main` rồi reapply từng file Trademark/PP/TOS một cách có chọn lọc.

## File counts

| Loại | Số file |
|---|---|
| Added | 28 |
| Modified | 3 (`app.py`, `App.tsx`, `tsconfig.app.json`) |
| Deleted | 0 |

**Không có file LF4 nào bị xóa hay sửa.**

## Phạm vi tính năng

### 1. Trademark Check (proxy module)
- BE: `legal-workflow-be/src/modules/trademark/` — router proxy
- FE: `services/trademarkAgent.ts` + test `__tests__/tm-auto-approve.test.ts`
- Endpoints: `POST /api/legal/trademark/submit`, `GET /api/legal/trademark/status/{job_id}`
- **Lưu ý:** đây là proxy đơn giản, KHÔNG có cooldown / fail-fast / agent trace. Nếu cần thay bằng module đầy đủ với các tính năng đó, em sẵn sàng phối hợp.

### 2. PP/TOS Generator
- Engine: `services/policyGen.ts` + `services/generation/engine.ts`
- 7 templates: PP (general/health/dating-ai), TOS (general/health/face-data-ai), registry
- Page: `pages/PolicyPreviewPage.tsx` — route `/legal/policy-preview`

### 3. Shared infrastructure
- `stores/tasksStore.ts` — Zustand store cho task state
- `components/ui/{Badge,EmptyState,LoadingSpinner,OfflineBanner}.tsx`
- `config/ui.ts`, `constants/taskMaps.ts`
- `styles/design-system.css`, `styles/global.css` — additive, KHÔNG đè OKLCH design system của main

## File `.proposal.tsx` — chờ quyết định

4 file của em có version trùng tên với main. Để anh tự quyết, em lưu thành `.proposal.tsx` thay vì ghi đè:

| Active (main giữ nguyên) | Proposal |
|---|---|
| `services/api.ts` | `services/api.proposal.ts` |
| `pages/DashboardPage.tsx` | `pages/DashboardPage.proposal.tsx` |
| `pages/CreateTaskPage.tsx` | `pages/CreateTaskPage.proposal.tsx` |
| `pages/MyTasksPage.tsx` | `pages/MyTasksPage.proposal.tsx` |

Các file `.proposal.*` đã được exclude khỏi `tsconfig.app.json` (không build, không typecheck). Cách dùng:
- **Adopt:** rename `*.proposal.tsx` → `*.tsx` (overwrite version main)
- **Reject:** xóa file `.proposal.*`

Xem thêm: `legal-workflow-fe/src/PROPOSAL_FILES_README.md`

## File MODIFIED (3 file — chỉ ADD dòng, không xóa)

1. **`legal-workflow-be/src/app.py`**: +2 dòng (import + register `trademark_router`)
2. **`legal-workflow-fe/src/App.tsx`**: +2 dòng (import `PolicyPreviewPage` + route `policy-preview` dưới `/legal`)
3. **`legal-workflow-fe/tsconfig.app.json`**: +1 dòng (exclude pattern cho `.proposal.*`)

## Build status

- `npm install`: ✅ exit 0
- `npm run build` (Vite production): ✅ green, 1.37s, 823 kB bundle
- BE Python import: ⚠️ Python không có trên PATH máy local — sẽ verify khi CI/Cloud Run deploy

## Known issues — KHÔNG do PR này gây ra

`tsc --noEmit -p tsconfig.app.json` xuất ~30 lỗi ở:
- `__tests__/api/legalApi.test.ts` — TS6133 unused
- `__tests__/components/legal/*` — TS6133, TS2304 (`afterEach` not found)
- `__tests__/components/SidebarLF410.test.tsx`, `__tests__/components/shared/Badges.test.tsx` — TS6133
- `__tests__/e2e/LF410E2E.test.tsx`, `__tests__/types/lf410.test.ts` — TS6196 unused types
- `__tests__/pages/legal/ARLConfigPage.test.tsx` — TS2353 (`legal_type` không có trong type ARL)

Em đã xác minh các lỗi này đã có sẵn trên `origin/main` từ trước commit base, không phát sinh từ PR này. Vite build vẫn pass vì test files không nằm trong runtime bundle.

**Note phụ:** script `npm run typecheck` (`tsc --noEmit` không có `-b`) hiện là no-op vì root `tsconfig.json` chỉ có references và `files: []`. Nếu cần fix, đổi script thành `tsc -b` hoặc `tsc -p tsconfig.app.json --noEmit`.

## Test local

```bash
# Backend
cd legal-workflow-be
pip install -r requirements.txt
uvicorn src.app:create_app --factory --reload

# Frontend
cd legal-workflow-fe
npm install
npm run dev
```

Test routes:
- `POST /api/legal/trademark/submit` body `{"message": "..."}`
- `GET /api/legal/trademark/status/{job_id}`
- FE: `/legal/policy-preview` (navigate kèm `state.docs`)

## Recovery

Nếu cần lấy lại bản gốc đầy đủ (gồm 11 file overlap đã skip):
```bash
git checkout backup/trangcth-pre-reset
```
Tag trỏ vào commit `0a33f9ee`.
