# SUPER LEGAL PORTAL — HANDOFF REPORT
**Handoff from:** TrangCTH
**Date:** 05/05/2026
**Project:** Super Legal — Legal Workflow Portal
**Repo:** https://github.com/fcootest/lww

---

## 1. TỔNG QUAN DỰ ÁN

Super Legal là internal portal giúp Legal team Apero quản lý và tự động hóa quy trình pháp lý:
- Trademark check tự động bằng AI (USPTO, WIPO, VietnamIP)
- Generate Privacy Policy & Terms of Service tự động
- Dashboard quản lý toàn bộ order pháp lý

---

## 2. TECH STACK

| Layer | Tech |
|-------|------|
| Frontend | React + TypeScript + Vite + Tailwind CSS |
| State | Zustand |
| Backend | Python FastAPI (Google Cloud Run) |
| Backend URL | https://lww-backend-21672960606.asia-southeast1.run.app |
| Trademark Agent | https://agent-legal.coderhanoi.id.vn |
| API Docs | [Backend URL]/docs |

---

## 3. CÁCH CHẠY LOCAL

```bash
# Frontend
cd lww/legal-workflow-fe
npm install
npm run dev
# → http://localhost:5173

# Login dev mode
# Dùng Dev Mode trong login page, chọn user SEC1-SEC4
```

---

## 4. TÍNH NĂNG ĐÃ HOÀN THÀNH

### Dashboard (Trang chủ)
- Kanban board 4 cột: Chờ xử lý / Đang xử lý / Đã gửi duyệt / Đã duyệt
- Tasks sorted mới nhất lên đầu (theo created_at)
- Stat cards: tổng số theo trạng thái
- Search + Board/List toggle view

### Tạo Order
- 4 loại: Trademark, Copyright, Privacy Policy, Terms of Service
- Mã sản phẩm field → auto-generate title dạng TM-WEPU-050526
- Trademark: nhập app name + platform + keywords

### Trademark AI Check
- Submit: POST /api/legal/task/{tsi_id}/trademark-check/submit
- Poll mỗi 8s: GET /api/legal/task/{tsi_id}/trademark-check/status
- Nguồn: WIPO, USPTO, VietnamIP, StoreSearch, Google
- Decision gate:
  - Score ≥ 80 → Auto-approve → status APPROVED
  - Score 40-80 → Legal review (24h)
  - Score ≤ 40 → Reject + AI gợi ý tên thay thế
- Kết quả hiển thị: score ring + bảng kết quả từng nguồn

### Privacy Policy & TOS Generator
- 3 template: General, Health App, Dating AI
- User nhập: store name, app name, email, platform, permissions, data sections
- Placeholder system: {{USER_PROVIDED_DATA}}, {{AUTO_COLLECTED_DATA}}, {{THIRD_PARTY_DATA}}
- Export file .txt

### Login
- Google Workspace OAuth
- Dev mode: 4 tài khoản test (SEC1-SEC4)
- Design: 2 cột, trái vàng nhạt với Apero branding + illustration

---

## 5. CẤU TRÚC FILE QUAN TRỌNG

```
src/
├── pages/
│   ├── DashboardPage.tsx      # Trang chủ kanban
│   ├── CreateTaskPage.tsx     # Form tạo order
│   ├── TaskDetailPage.tsx     # Chi tiết task + trademark result
│   ├── MyTasksPage.tsx        # Danh sách task
│   └── LoginPage.tsx          # Login + Apero branding
├── services/
│   ├── trademarkAgent.ts      # Gọi Trademark API
│   ├── api.ts                 # Axios instance + auth
│   └── generation/
│       ├── engine.ts          # PP/TOS generation logic
│       └── templates/         # PP/TOS templates
├── stores/
│   └── tasksStore.ts          # Zustand global state
├── constants/
│   └── taskMaps.ts            # TYPE_MAP, STATUS_MAP, helpers
└── components/
    └── layout/
        ├── Sidebar.tsx        # Nav: Trang chủ, Tạo order, Danh sách, Báo cáo, Khối lượng
        └── AppLayout.tsx      # Header + layout wrapper
```

---

## 6. KNOWN ISSUES & WORKAROUNDS

| Issue | Status | Workaround |
|-------|--------|------------|
| Dashboard status sai | Backend trả PENDING cho tất cả | Frontend đọc localStorage trademark result để override status |
| VietnamIP SSL error | Backend agent lỗi certificate | Chờ backend agent team fix |
| Auto-approve duplicate | useEffect chạy lại khi reload | Check tsi?.status === 'APPROVED' trước khi gọi |
| localStorage dependency | Trademark result lưu local | Clear khi logout hoặc sau 24h |

---

## 7. PENDING ITEMS (chưa làm)

- [ ] **Deploy frontend** lên Vercel hoặc Cloud Run để team dùng chung
- [ ] **Google Drive integration** — lưu PP/TOS lên Drive của legal@apero.vn (cần IT cấp GCP Service Account)
- [ ] **Resubmit flow** — tạo order mới kế thừa history lần trước
- [ ] **Backend status sync** — backend cần trả đúng status từng task trong dashboard API
- [ ] **Config pages** — ConfigFilters, ConfigTDT, ConfigTRT, ConfigTST
- [ ] **Report pages** — SLA Report, Workload Report (routes đã có, chưa build UI)
- [ ] **Notification system** — alert khi trademark check xong

---

## 8. ENV VARIABLES

```env
# lww/legal-workflow-fe/.env.development
VITE_API_URL=https://lww-backend-21672960606.asia-southeast1.run.app
```

---

## 9. DEPLOYMENT

```bash
# Deploy frontend lên Vercel
cd lww/legal-workflow-fe
vercel --prod

# Sau deploy cần set env:
vercel env add VITE_API_URL
# Value: https://lww-backend-21672960606.asia-southeast1.run.app
```

---

## 10. CONTACTS

| Role | Person |
|------|--------|
| Frontend dev (handoff) | TrangCTH |
| Backend team | Team LWW |
| Trademark Agent | CoderHanoi team |
| Legal team (user) | legal@apero.vn |

---

*Generated: 05/05/2026 — Super Legal v1.0*
