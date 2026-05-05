# UI Refactor Plan — `src/pages/`

Analysis of all 12 page components in [src/pages/](src/pages/). Per-page breakdown of JSX structure vs. business logic, plus cross-page extraction opportunities.

**No files have been modified.** This is analysis only.

---

## Legend

- **PURE UI** — JSX, classNames, layout, styled primitives. Depends only on props/simple local UI state (e.g. `expanded`, `activeTab`).
- **LOGIC** — `useEffect` fetching, API calls, mutations, routing side effects, validation, derived computation, `localStorage`, store hooks.
- **MIXED** — JSX block whose conditionals/handlers bake business rules into markup. Extractable only after lifting the rule.

---

## 1. [ConfigFiltersPage.tsx](src/pages/ConfigFiltersPage.tsx) — 81 lines

### JSX Structure
```
<div data-testid="config-filters-page">
  <h2 className="text-2xl font-bold mb-6">Filter Configuration</h2>
  {loading
    ? <div className="text-gray-500">Loading filters...</div>
    : <div className="space-y-6">
        {Object.entries(grouped).map(([tstL1, fields]) =>
          <div className="bg-white rounded-lg shadow p-6">      // Card
            <h3 className="text-lg font-semibold mb-3">{tstL1}</h3>
            <table className="w-full">
              <thead><tr className="border-b">...th.text-left.p-2.text-sm</tr></thead>
              <tbody>{fields.map(f => <tr className="border-b">...</tr>)}</tbody>
            </table>
          </div>)}
        // Empty state: <div className="bg-white rounded-lg shadow p-6"><p className="text-gray-500">…</p></div>
      </div>}
</div>
```
Classes: plain Tailwind (`bg-white rounded-lg shadow`, `text-2xl`, `space-y-6`, `text-gray-500`, `text-red-600`). No design-system primitives — raw `<table>`, `<span>`.

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| `useState<FilterConfig[]>`, `useState(loading)` | [13-15](src/pages/ConfigFiltersPage.tsx#L13-L15) | LOGIC |
| `useEffect` → `api.get('/api/legal/config/filters')` | [17-23](src/pages/ConfigFiltersPage.tsx#L17-L23) | LOGIC |
| `grouped = filters.reduce(...)` group-by `tst_l1` | [26-30](src/pages/ConfigFiltersPage.tsx#L26-L30) | LOGIC (derived) |
| Outer wrapper, title, loading/empty states | [33-38, 72-76](src/pages/ConfigFiltersPage.tsx#L33) | PURE UI |
| Group card + table render | [42-70](src/pages/ConfigFiltersPage.tsx#L42-L70) | PURE UI (props only) |
| Required text color conditional `f.required ? 'text-red-600' : 'text-gray-400'` | [59](src/pages/ConfigFiltersPage.tsx#L59) | PURE UI |

### Extraction Opportunities
- `<FilterGroupCard tstL1={...} fields={...} />` — entire `.bg-white.rounded-lg.shadow.p-6` block.
- `<ConfigPageShell title loading empty>{children}</>` — wraps loading + empty + title pattern repeated in all four Config pages.
- `<Tag>{text}</Tag>` — the inline `px-2 py-0.5 bg-gray-100 rounded text-xs` pill pattern (also appears in ConfigTDTPage, ConfigTRTPage).

---

## 2. [ConfigTDTPage.tsx](src/pages/ConfigTDTPage.tsx) — 68 lines

### JSX Structure
```
<div data-testid="config-tdt-page">
  <h2 className="text-2xl font-bold mb-6">Task Document Types (TDT)</h2>
  {loading
    ? <div className="text-gray-500">…</div>
    : <div className="bg-white rounded-lg shadow">
        <table className="w-full">
          <thead><tr className="border-b bg-gray-50">...p-3.text-sm</tr></thead>
          <tbody>
            {docTypes.map(dt =>
              <tr className="border-b hover:bg-gray-50">
                <td className="p-3 font-mono text-sm">{dt.code}</td>
                ...
                <td><div className="flex flex-wrap gap-1">
                  {dt.allowed_extensions.map(ext =>
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs">{ext}</span>)}
                </div></td>
              </tr>)}
          </tbody>
        </table>
        // Empty state fallback paragraph
      </div>}
</div>
```

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| State + fetch | [13-22](src/pages/ConfigTDTPage.tsx#L13-L22) | LOGIC |
| Entire render tree | [24-66](src/pages/ConfigTDTPage.tsx#L24-L66) | PURE UI |

### Extraction Opportunities
- `<ExtensionBadge>.pdf</ExtensionBadge>` — the `px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs` tag. Shared with ConfigTRTPage permission chips (just different colour).
- Shared **ConfigTable** (`code | name | description | extras`) — exact same layout as ConfigTRTPage; only the last column varies.

---

## 3. [ConfigTRTPage.tsx](src/pages/ConfigTRTPage.tsx) — 68 lines

**Structurally identical to ConfigTDTPage**, differing only in:
- Data shape (`Role` vs `DocType`, `permissions` vs `allowed_extensions`).
- Chip colour: `bg-blue-50 text-blue-700` at [51](src/pages/ConfigTRTPage.tsx#L51) vs. `bg-gray-100 text-gray-700` in TDT.
- Endpoint `/api/legal/config/trt` vs `/config/tdt`.

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| State + fetch | [13-22](src/pages/ConfigTRTPage.tsx#L13-L22) | LOGIC |
| Entire render tree | [24-66](src/pages/ConfigTRTPage.tsx#L24-L66) | PURE UI |

### Extraction Opportunities
- **Merge with ConfigTDTPage** into a single `<SimpleConfigTable columns={...} rows={...} />` driven by a column spec. Parent pages become ~15 lines each.
- `<PermissionBadge>{perm}</PermissionBadge>` — reuse ChipBadge with `variant="info"`.

---

## 4. [ConfigTSTPage.tsx](src/pages/ConfigTSTPage.tsx) — 66 lines

### JSX Structure
```
<div data-testid="config-tst-page">
  <h2 className="text-2xl font-bold mb-6">Task Structure Tree (TST)</h2>
  {loading
    ? <div className="text-gray-500">Loading tree...</div>
    : <div className="bg-white rounded-lg shadow p-6">
        {tree.map(node => <TreeItem node={node} />)}
      </div>}
</div>

// TreeItem (recursive, defined in same file)
<div style={{ marginLeft: depth * 24 }}>
  <div className="flex items-center py-2 px-2 hover:bg-gray-50 rounded cursor-pointer" onClick={toggle}>
    {hasChildren && <span className="mr-2 text-gray-400 text-xs">{expanded ? '▼' : '▶'}</span>}
    {!hasChildren && <span className="mr-2 w-3" />}
    <span className="font-mono text-sm text-gray-500 mr-2">{node.code}</span>
    <span className="text-sm">{node.name}</span>
    <span className="ml-2 text-xs text-gray-400">L{node.level}</span>
  </div>
  {expanded && hasChildren && node.children!.map(c => <TreeItem node={c} depth={depth+1} />)}
</div>
```

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| `TreeItem` component + `useState(expanded)` | [12-35](src/pages/ConfigTSTPage.tsx#L12-L35) | PURE UI (local `expanded` state is view-only) |
| State + fetch in page | [38-47](src/pages/ConfigTSTPage.tsx#L38-L47) | LOGIC |
| Outer shell render | [49-65](src/pages/ConfigTSTPage.tsx#L49-L65) | PURE UI |

### Extraction Opportunities
- `TreeItem` already is a pure presentational component — move it to `src/components/ui/TreeItem.tsx` so `TaskDetailPage`'s progress tree can reuse the expand/collapse logic.
- Same `<ConfigPageShell>` as above.

---

## 5. [CreateTaskPage.tsx](src/pages/CreateTaskPage.tsx) — 659 lines  **[HIGHEST REFACTOR VALUE]**

### JSX Structure
```
<div data-testid="create-task-page" style={{ maxWidth: 880, margin: '0 auto' }}>
  <nav className="flex items-center gap-2 text-[13px] mb-4">     // Breadcrumb
    <Link to="/legal">Trang chủ</Link> / <span>Tạo yêu cầu mới</span>
  </nav>

  <Stepper current={step} />                                     // 3-step visual indicator

  <div className="bg-white rounded-2xl" style={{ border, padding: '40px 44px', boxShadow }}>  // Form card
    {error && <div className="mb-6 p-4 rounded-xl" style={{ bg: '#FFF0F0', color: '#E5484D' }}>…</div>}
    {success && <div className="mb-6 p-4 rounded-xl" style={{ bg: '#DDF3E4', color: '#30A46C' }}>…</div>}

    {step === 1 && (                                             // CheckTypeSelector
      <div>
        <h2 className="text-[20px] font-bold text-center">…</h2>
        <Label required>Tiêu đề đơn kiểm tra</Label>
        <input …className={iCls} style={input} />
        <Label required>Loại kiểm tra</Label>
        <div className="grid grid-cols-2 gap-4">
          {CHECK_TYPES.map(ct => <button className="rounded-2xl">{icon + label + desc + selected-check}</button>)}
        </div>
      </div>
    )}

    {step === 2 && checkType === 'trademark' && (                // TrademarkForm (~155 lines)
      <div>
        <SectionTitle>Thông tin ứng dụng</SectionTitle>
        <div className="grid grid-cols-[1fr_240px] gap-8">       // Left repeater + right dropzone
          <div>{tmAppNames.map(...)} <button>+ Thêm tên</button> <Label>Platform</Label> <radio-group/></div>
          <div>App Icon dropzone (.rounded-2xl.border-2.border-dashed, h=220)</div>
        </div>
        <SectionTitle>Nội dung kiểm tra</SectionTitle>
        <keywords-repeater/>
        <div className="grid grid-cols-2 gap-6"> <textarea shortDesc/> <textarea longDesc/> </div>
        <SectionTitle>Tài liệu hình ảnh</SectionTitle>
        <div className="grid grid-cols-2 gap-6"><dropzone h=140 screenshot/><dropzone h=140 feature/></div>
      </div>
    )}

    {step === 2 && checkType === 'copyright' && (                // CopyrightForm (~70 lines)
      <div>
        <SectionTitle>Thông tin yêu cầu</SectionTitle>
        <input cpAppName/>
        <SectionTitle>Tài liệu so sánh UI/UX</SectionTitle>
        <div className="rounded-2xl flex flex-col items-center…border-2 border-dashed">…primary dropzone…</div>
        <input type="file" hidden id="cp-file-input" />
        <label htmlFor="cp-file-input" className="inline-flex…">Chọn file từ máy tính</label>
        <SectionTitle>Yêu cầu file so sánh (SOP LF211)</SectionTitle>
        <div className="rounded-xl p-5 space-y-3" bg="#FAFAFA">{checklistRules.map(...)}</div>
        <textarea cpNotes/>
      </div>
    )}

    {step === 2 && checkType === 'privacy_policy' && (           // PrivacyPolicyForm (~60 lines)
      <div>
        <BasicInfoGrid … />                                      // already extracted (3x3 grid)
        <SectionTitle>Permissions</SectionTitle>
        <div className="grid grid-cols-[1fr_1fr_90px] gap-5">{header}</div>
        {ppPermissions.map(perm => <div className="grid grid-cols-[1fr_1fr_90px]"><input name/><input desc/><checkbox/></div>)}
        <button>+ Thêm permission</button>
        <SectionTitle>Data Collection</SectionTitle>
        {[userProvided, autoCollected, thirdParty].map(group => <div>header-row + repeater + "+ Thêm dòng"</div>)}
        <SectionTitle>Yêu cầu đặc biệt</SectionTitle>
        <textarea ppNotes/> + AI-hint pill
      </div>
    )}

    {step === 2 && checkType === 'terms_of_use' && (             // TermsOfUseForm (~60 lines)
      <div>
        <BasicInfoGrid … />
        <div className="grid grid-cols-2 gap-12">
          <div>
            <SectionTitle>Subscriptions & Payments</SectionTitle>
            <yes/no pill-toggle/>
            {tuHasSub === 'yes' && <fields-list/>}
          </div>
          <div><SectionTitle>User Restrictions</SectionTitle><fields-list/></div>
        </div>
        <SectionTitle>Yêu cầu đặc biệt</SectionTitle>
        <textarea tuNotes/> + AI-hint pill
      </div>
    )}

    {step === 3 && (                                             // ConfirmationStep
      <div className="text-center py-6">
        <check-circle/><h2>Xác nhận tạo yêu cầu</h2><summary-card/>
      </div>
    )}
  </div>

  <div className="flex items-center justify-between mt-6 pb-6">   // Footer nav
    <button>Huỷ / Quay lại</button>
    <span>Bước {step} / 3</span>
    <button Tiếp tục / Xác nhận gửi />
  </div>
</div>
```

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| `Label` helper | [37-39](src/pages/CreateTaskPage.tsx#L37-L39) | **PURE UI** (already extractable) |
| `SectionTitle` helper | [41-49](src/pages/CreateTaskPage.tsx#L41-L49) | **PURE UI** |
| `Stepper` component | [52-70](src/pages/CreateTaskPage.tsx#L52-L70) | **PURE UI** |
| `BasicInfoGrid` (6 inputs: projectId/name/store/foundation/email/categories) | [73-92](src/pages/CreateTaskPage.tsx#L73-L92) | **PURE UI** (already controlled-component pattern) |
| Constants: `FOUNDATIONS`, `CATEGORIES`, `DOC_TYPES`, `ORDER_OPTIONS`, `CHECK_TYPES`, `ICON_BG` | [13-31](src/pages/CreateTaskPage.tsx#L13-L31) | Config data (move to `config/ui.ts`) |
| 29 `useState` hooks for 4 form variants | [98-130](src/pages/CreateTaskPage.tsx#L98-L130) | **LOGIC** — form state |
| `useEffect setHeader` | [132](src/pages/CreateTaskPage.tsx#L132) | LOGIC (side effect) |
| `toggleArr` helper | [134](src/pages/CreateTaskPage.tsx#L134) | LOGIC (pure fn) |
| `handleSubmit` — Privacy/Terms → `generateDocument()` → navigate; Trademark/Copyright → `api.post` with offline fallback caching to `localStorage` | [136-203](src/pages/CreateTaskPage.tsx#L136-L203) | **LOGIC** (heavy) — API, navigation, cache, document generation |
| Step 1 check-type card grid | [223-259](src/pages/CreateTaskPage.tsx#L223-L259) | PURE UI (consumes `CHECK_TYPES`, `checkType`, setter) |
| Step 2 Trademark form | [264-420](src/pages/CreateTaskPage.tsx#L264-L420) | MIXED — the `.map` mutation handlers (e.g. `const n = [...tmAppNames]; n[i] = …; setTmAppNames(n)`) inline array edits. Extractable with a `<RepeaterInput values onChange />` component. |
| Step 2 Copyright form | [423-494](src/pages/CreateTaskPage.tsx#L423-L494) | MIXED — file input reads `e.target.files?.[0]`, updates `cpFileName`. The SOP checklist is PURE UI (static array). |
| Step 2 Privacy Policy form | [497-557](src/pages/CreateTaskPage.tsx#L497-L557) | MIXED — inline setter-dispatch map at [501](src/pages/CreateTaskPage.tsx#L501) couples form to state shape. |
| Step 2 Terms form | [560-617](src/pages/CreateTaskPage.tsx#L560-L617) | Same MIXED pattern as Privacy. |
| Step 3 confirmation | [620-633](src/pages/CreateTaskPage.tsx#L620-L633) | PURE UI (reads `title`, `checkType`) |
| Footer nav | [637-656](src/pages/CreateTaskPage.tsx#L637-L656) | MIXED — validation (`step === 1 ? !(title.trim() && checkType) : false`) is logic baked into `disabled` prop. |

### Extraction Opportunities (ranked)
1. **`<RepeaterInput values onChange maxLength counter />`** — used by `tmAppNames` ([278-300](src/pages/CreateTaskPage.tsx#L278-L300)), `tmKeywords` ([346-366](src/pages/CreateTaskPage.tsx#L346-L366)), and the three PP data collection repeaters ([529-537](src/pages/CreateTaskPage.tsx#L529-L537)). Currently duplicated 5 times.
2. **`<FileDropzone height iconPath primary secondary tertiary onFileSelect />`** — used 4×: App Icon ([323-334](src/pages/CreateTaskPage.tsx#L323-L334)), Screenshot ([396-405](src/pages/CreateTaskPage.tsx#L396-L405)), Feature ([406-416](src/pages/CreateTaskPage.tsx#L406-L416)), Copyright comparison ([439-454](src/pages/CreateTaskPage.tsx#L439-L454)). Also in TaskDetailPage upload panel.
3. **`<CheckTypeSelector types value onChange />`** — step 1 grid ([234-258](src/pages/CreateTaskPage.tsx#L234-L258)).
4. **`<TrademarkForm state setState />`**, **`<CopyrightForm>`**, **`<PrivacyPolicyForm>`**, **`<TermsOfUseForm>`** — each step-2 branch becomes one component receiving its slice of state. Logic (`handleSubmit`'s payload builders) lifts to a `useCreateTaskSubmit()` hook.
5. **`<Stepper>`** (already pure) — move to `src/components/ui/Stepper.tsx`.
6. **`<BasicInfoGrid>`** (already pure) — move and share.
7. **`<AiHintPill>`** — the `ppNotes.trim()`/`tuNotes.trim()` purple sparkle ([549-554](src/pages/CreateTaskPage.tsx#L549-L554), [609-614](src/pages/CreateTaskPage.tsx#L609-L614)) is duplicated verbatim.
8. **`<FormFooterNav step maxSteps onBack onNext submitting />`** — footer at [637-656](src/pages/CreateTaskPage.tsx#L637-L656).
9. **`useCreateTaskSubmit(checkType, formState)`** hook — encapsulates the 67-line `handleSubmit` + offline cache fallback.
10. **`<AlertBanner variant="error|success">`** — the error/success banners at [219-220](src/pages/CreateTaskPage.tsx#L219-L220).

---

## 6. [DashboardPage.tsx](src/pages/DashboardPage.tsx) — 235 lines

### JSX Structure
```
<div data-testid="dashboard-page" className="space-y-5">
  {offline && <div className="flex items-center px-4 py-3 rounded-xl" bg="#FFF0D1">Offline banner</div>}

  <div className="grid grid-cols-4 gap-4">                       // Stat cards
    {statCards.map(c =>
      <button className="rounded-2xl text-left transition-all"
              style={{ padding, background: c.bg, border: on ? 2px solid : 1px solid }}>
        <div className="flex items-center justify-between mb-3">
          <p style={{color: c.color}}>{c.label}</p>
          <div className="w-9 h-9 rounded-xl"><svg path={STAT_ICONS[c.key]}/></div>
        </div>
        <p className="text-[34px] font-bold">{c.value}</p>
      </button>)}
  </div>

  <div className="bg-white rounded-2xl" border="1px solid #E8E8EC">   // Task list card
    <div className="flex items-center justify-between h-14 px-6" border-b>   // Toolbar
      <span>Danh sách yêu cầu</span>
      <div className="flex items-center gap=10">
        <div className="relative">                               // Search w/ icon
          <svg className="absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="text" placeholder="Tìm kiếm..." />
        </div>
        <select>{status options}</select>
        <select>{type options}</select>
        <span>{tasks.length} yêu cầu</span>
      </div>
    </div>
    <table className="w-full">
      <thead><tr bg="#FAFAFA"><th>Tên</th><th w=150>Danh mục</th><th w=160>Trạng thái</th>
        {isAdmin && <th w=140>PIC</th>}<th w=110>Cập nhật</th><th w=100>Thao tác</th></tr></thead>
      <tbody>
        {tasks.length === 0 && <tr><td colSpan><EmptyState icon doc-plus/></td></tr>}
        {tasks.map(t => <tr hover:bg-[#FAFAFB]>
          <td><button onClick=navigate>{title}</button><p mono>{code}</p></td>
          <td><TypeBadge type={t.type}/></td>
          <td><StatusBadge status={t.status}/></td>
          {isAdmin && <td>avatar + name</td>}
          <td>{date}</td>
          <td><button>Xem chi tiết</button></td>
        </tr>)}
      </tbody>
    </table>
  </div>
</div>
```
Dominant inline-style palette: `#5B5BD6` primary, `#E8E8EC` border, `#FAFAFA` zebra, `#8B8D98` muted, `#1C2024` text.

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| `STAT_ICONS` constant | [20-25](src/pages/DashboardPage.tsx#L20-L25) | UI config |
| `StatusBadge` inline component | [27-35](src/pages/DashboardPage.tsx#L27-L35) | **PURE UI** (consumes `getStatus()` from config) |
| `TypeBadge` inline component | [37-45](src/pages/DashboardPage.tsx#L37-L45) | **PURE UI** |
| `useNavigate`, `useHeader`, `useAuthStore` | [48-50](src/pages/DashboardPage.tsx#L48-L50) | LOGIC |
| `isAdmin` derivation | [51](src/pages/DashboardPage.tsx#L51) | LOGIC |
| `useState` × 5 (data, loading, error, search, filters, offline) | [52-70](src/pages/DashboardPage.tsx#L52-L70) | LOGIC |
| `useEffect setHeader` with JSX action button | [59-68](src/pages/DashboardPage.tsx#L59-L68) | MIXED — JSX (`"Thêm yêu cầu mới"` button) is inline but attached to effect |
| `useEffect` → `api.get('/api/legal/dashboard')` with localStorage cache fallback | [72-90](src/pages/DashboardPage.tsx#L72-L90) | **LOGIC** |
| Loading / error early returns | [92-93](src/pages/DashboardPage.tsx#L92-L93) | MIXED — loading/error JSX coupled to page-level render |
| `statCards` derivation | [96-101](src/pages/DashboardPage.tsx#L96-L101) | LOGIC (UI-style config) |
| Client-side filter chain | [103-106](src/pages/DashboardPage.tsx#L103-L106) | LOGIC |
| Offline banner JSX | [112-118](src/pages/DashboardPage.tsx#L112-L118) | PURE UI |
| Stat card grid | [121-143](src/pages/DashboardPage.tsx#L121-L143) | MIXED — button also toggles `statusFilter`, so it's both display + filter-controller |
| Toolbar (search + filters) | [147-176](src/pages/DashboardPage.tsx#L147-L176) | MIXED — controlled inputs |
| Task table | [179-231](src/pages/DashboardPage.tsx#L179-L231) | MIXED — rows include navigate handlers; PIC column is admin-gated |
| Empty state | [191-199](src/pages/DashboardPage.tsx#L191-L199) | PURE UI |

### Extraction Opportunities
- `<StatusBadge>` / `<TypeBadge>` — identical code in DashboardPage and MyTasksPage. Promote to `src/components/ui/Badge.tsx`.
- `<StatCard label value color bg icon selected onClick>` — one card from [122-142](src/pages/DashboardPage.tsx#L122-L142).
- `<OfflineBanner>` — exact markup shared with MyTasksPage.
- `<SearchInput value onChange />` (icon + offset padding pattern) — shared with MyTasksPage.
- `<TaskRow task isAdmin onOpen />` — shared row used by DashboardPage and MyTasksPage; render differences are column-level only.
- `<EmptyTaskList onCreate />` — the folder+plus icon empty state ([191-199](src/pages/DashboardPage.tsx#L191-L199)) is also in MyTasksPage ([143-149](src/pages/MyTasksPage.tsx#L143-L149)), verbatim.
- `<LoadingSpinner label>` — duplicated inline across pages.
- `useDashboardData()` hook — extracts fetch + cache + offline state.
- `useTaskFilters(tasks)` hook — search/status/type client filter logic.

---

## 7. [LoginPage.tsx](src/pages/LoginPage.tsx) — 152 lines

### JSX Structure
```
<div className="min-h-screen bg-surface-secondary flex items-center justify-center px-4">
  <div className="w-full max-w-sm">
    <div className="text-center mb-8">                          // Brand
      <div className="w-14 h-14 rounded-xl bg-primary shadow-lg">S</div>
      <h1>SuperLegal</h1><p>Legal compliance management</p>
    </div>
    <div className="bg-white rounded-lg border border-border p-7">  // Card
      {err && <ErrorBanner/>}
      <p>Sign in with your company account</p>
      <div ref={gRef} />                                         // Google-rendered button
      {busy && <spinner + "Authenticating..."/>}
      <div className="relative my-6">                            // Divider
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t"/></div>
        <div className="relative flex justify-center"><button>Dev Mode [+/-]</button></div>
      </div>
      {dev && <div className="space-y-1.5">
        {DEVS.map(u => <button className="w-full flex items-center gap-3 rounded-lg border">
          <div className={`w-8 h-8 rounded-lg ${SEC_COLORS[u.sec]}`}>{u.label[0]}</div>
          <div className="flex-1 text-left">
            <div className="flex items-center gap-2"><span>{u.label}</span><span className={SEC_COLORS}>{u.sec}</span></div>
            <p>{u.desc}</p>
          </div>
          <svg chevron/>
        </button>)}
      </div>}
    </div>
    <p>SuperLegal v1.0</p>
  </div>
</div>
```

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| `CID`, `DEVS`, `SEC_COLORS` constants | [6-15](src/pages/LoginPage.tsx#L6-L15) | Config data |
| `useNavigate`, `useAuthStore`, refs, state | [20-25](src/pages/LoginPage.tsx#L20-L25) | LOGIC |
| `done()` — role mapping (`isAdminUser`) + setAuth + navigate | [27-37](src/pages/LoginPage.tsx#L27-L37) | **LOGIC** |
| `useEffect` — Google Identity Services init + poll-retry | [39-55](src/pages/LoginPage.tsx#L39-L55) | **LOGIC** (side effect, 3rd-party) |
| `OFFLINE_USERS` dev fallback data | [58-63](src/pages/LoginPage.tsx#L58-L63) | LOGIC — but defined inside component scope (should hoist) |
| `devLogin()` — api.post + offline fallback | [65-81](src/pages/LoginPage.tsx#L65-L81) | **LOGIC** |
| Brand block | [87-93](src/pages/LoginPage.tsx#L87-L93) | PURE UI |
| Error banner | [97-102](src/pages/LoginPage.tsx#L97-L102) | PURE UI |
| Google button container | [104-105](src/pages/LoginPage.tsx#L104-L105) | PURE UI (ref target) |
| `busy` spinner | [107-112](src/pages/LoginPage.tsx#L107-L112) | PURE UI |
| Dev divider | [114-122](src/pages/LoginPage.tsx#L114-L122) | PURE UI |
| Dev user list | [125-145](src/pages/LoginPage.tsx#L125-L145) | MIXED — button triggers `devLogin(email)` |

### Extraction Opportunities
- `<AuthCard>{children}</>` — white card + shadow with the error banner slot.
- `<LoginBrand>` — the logo + title + tagline block.
- `<DevUserList users onSelect disabled>` — the dev-mode panel.
- `<ErrorBanner message>` — alarm-triangle + red text, also present in CreateTaskPage and TaskDetailPage.
- `useGoogleAuth(callback)` hook — encapsulates the poll-for-`window.google` effect.
- Hoist `OFFLINE_USERS` to module scope — currently redefined on every render.

### Note
LoginPage is fundamentally **auth-coupled**. The JSX is extractable but the page itself won't shrink much; most refactor win is hoisting the `useGoogleAuth` hook and the dev panel.

---

## 8. [MyTasksPage.tsx](src/pages/MyTasksPage.tsx) — 207 lines

### JSX Structure
Nearly identical shell to DashboardPage's task list:
```
<div data-testid="my-tasks-page">
  {offline && <OfflineBanner/>}
  <div className="bg-white rounded-2xl" border>
    <div className="flex items-center justify-between px-6 h-14">     // Toolbar
      <span>Danh sách yêu cầu</span>
      <SearchInput/> <StatusSelect/> <TypeSelect/> <count/>
    </div>
    {loading
      ? <LoadingSpinner/>
      : <table data-testid="tasks-table">
          <thead><tr bg="#FAFAFA"><th>Tên</th><th w=150>Danh mục</th><th w=160>Trạng thái</th>
            <th w=120>Người tạo</th><th w=100>Ngày</th><th w=90>Thao tác</th></tr></thead>
          <tbody>
            {tasks.length === 0 ? <EmptyState/> : tasks.map(t => <tr onClick=navigate>
              <td>title + code</td><td><TypeBadge/></td><td><StatusBadge/></td>
              <td>avatar+creator</td><td>{date}</td><td><button Xem/></td>
            </tr>)}
          </tbody>
        </table>}
    {totalPages > 1 && <Pagination/>}
  </div>
</div>
```

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| `StatusBadge`, `TypeBadge` in-file (duplicated from DashboardPage) | [16-34](src/pages/MyTasksPage.tsx#L16-L34) | PURE UI (duplicated) |
| `useNavigate`, `useSearchParams`, 7 `useState` | [37-46](src/pages/MyTasksPage.tsx#L37-L46) | LOGIC |
| `useEffect` fetch with params + localStorage cache + offline fallback (deps: page, pageSize, filterType, filterStatus, search) | [48-75](src/pages/MyTasksPage.tsx#L48-L75) | **LOGIC** |
| `totalPages` derivation | [77](src/pages/MyTasksPage.tsx#L77) | LOGIC |
| Offline banner | [83-88](src/pages/MyTasksPage.tsx#L83-L88) | PURE UI (dup of DashboardPage) |
| Toolbar | [93-121](src/pages/MyTasksPage.tsx#L93-L121) | MIXED (resets page on filter change: `setPage(1)`) |
| Loading spinner | [124-128](src/pages/MyTasksPage.tsx#L124-L128) | PURE UI |
| Table + empty state | [130-188](src/pages/MyTasksPage.tsx#L130-L188) | MIXED — per-row `taskId/taskCode/taskType/creator/date` normalisation at [151-156](src/pages/MyTasksPage.tsx#L151-L156) is data-adapter logic mixed into render. Row `onClick` and cell `Xem` share nav target; `stopPropagation` logic is UI-only. |
| Pagination | [192-202](src/pages/MyTasksPage.tsx#L192-L202) | MIXED — controlled prev/next |

### Extraction Opportunities
- Everything identified in DashboardPage: `StatusBadge`, `TypeBadge`, `OfflineBanner`, `SearchInput`, `TaskTableToolbar`, `TaskRow`, `EmptyTaskList`, `LoadingSpinner`.
- `<Pagination page total onPageChange />` — rendered only here, but generic.
- `useMyTasks({ page, pageSize, filterType, filterStatus, search })` hook — wraps the fetch, cache, offline logic.
- Row normalisation (`taskId || tsi_id || id`, etc.) belongs in a `normalizeTask()` mapper or in the API layer so the row component gets a clean `Task`.

---

## 9. [PolicyPreviewPage.tsx](src/pages/PolicyPreviewPage.tsx) — 199 lines

### JSX Structure
```
<div style={{ maxWidth: 1000, margin: '0 auto' }}>
  {docs.length > 1 && <div className="flex mb-5 gap=8">          // Tabs
    {docs.map(d => <button bg/border switch-activeDoc>{label}</button>)}
  </div>}

  <div className="grid grid-cols-[1fr_280px] gap=20">            // Main layout
    <div className="bg-white rounded-2xl" padding="36px 40px">   // LEFT: document preview
      <div className="flex items-center justify-between mb-6">
        <div><h2>PRIVACY POLICY | TERM OF USE</h2><p>Template: {label} ({code})</p></div>
        <StatusBadge status={currentStatus}/>
      </div>
      {doc.hasAiContent && <div className="bg-[#EEEDFC]" rounded-xl>AI content notice</div>}
      <div style={{ display: flex, flexDirection: column, gap: 20 }}>
        {doc.sections.map(section =>
          <div style={section.isAiInserted ? { purple-left-border } : {}}>
            {level === 'document_title' ? <h2/> :
             level === 'section' ? <div flex gap=8><h3/>{isAiInserted && <AI-pill/>}</div> :
             <p subsection/>}
            {section.content.map(paragraph => {
              if (paragraph.startsWith('- ')) return <p pl-4/>
              if (paragraph.startsWith('[Nội dung bổ sung…')) return <p purple/>
              return <p default/>
            })}
          </div>)}
      </div>
    </div>

    <div className="flex flex-col gap=16">                       // RIGHT: Sidebar (4 cards)
      <div className="bg-white rounded-2xl">                     // Status card
        <p>Trạng thái</p><StatusBadge/><meta rows/>
      </div>
      {nextSteps.length > 0 && <div>Thao tác card{nextSteps.map(<button primary|secondary/>)}</div>}
      {(in_review || needs_legal_review) && <div>Ghi chú review <textarea/></div>}
      <div>Xuất tài liệu <button Tải txt/><button disabled PDF/><button disabled Word/></div>
      <button Quay về Dashboard/>
    </div>
  </div>
</div>
```

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| `StatusBadge` (uses `GENERATION_STATUS_CONFIG`) | [7-15](src/pages/PolicyPreviewPage.tsx#L7-L15) | PURE UI |
| `useLocation`, `useNavigate`, `useHeader`, `docs` from router state | [18-22](src/pages/PolicyPreviewPage.tsx#L18-L22) | LOGIC |
| `useState(activeDoc, statuses, reviewNote)` | [22-24](src/pages/PolicyPreviewPage.tsx#L22-L24) | LOGIC |
| `useEffect setHeader` | [26](src/pages/PolicyPreviewPage.tsx#L26) | LOGIC |
| Empty-docs fallback | [28-41](src/pages/PolicyPreviewPage.tsx#L28-L41) | MIXED — UI with navigate CTA |
| `updateStatus` with `canTransitionStatus` guard | [46-50](src/pages/PolicyPreviewPage.tsx#L46-L50) | **LOGIC** — state machine |
| `nextSteps` derivation — 6 possible transitions | [52-58](src/pages/PolicyPreviewPage.tsx#L52-L58) | **LOGIC** |
| `handleExportText` — Blob + createObjectURL + click-download | [60-66](src/pages/PolicyPreviewPage.tsx#L60-L66) | **LOGIC** (browser APIs) |
| Doc tabs | [71-81](src/pages/PolicyPreviewPage.tsx#L71-L81) | PURE UI |
| Document preview pane | [85-138](src/pages/PolicyPreviewPage.tsx#L85-L138) | MIXED — the paragraph classifier at [125-134](src/pages/PolicyPreviewPage.tsx#L125-L134) is content-rule logic embedded in render |
| Status card | [142-150](src/pages/PolicyPreviewPage.tsx#L142-L150) | PURE UI |
| Actions card | [152-165](src/pages/PolicyPreviewPage.tsx#L152-L165) | PURE UI (consumes `nextSteps`) |
| Review-note card | [167-175](src/pages/PolicyPreviewPage.tsx#L167-L175) | PURE UI (conditional on status) |
| Export card | [177-190](src/pages/PolicyPreviewPage.tsx#L177-L190) | MIXED — `handleExportText` call on one button |
| Dashboard return | [192-194](src/pages/PolicyPreviewPage.tsx#L192-L194) | PURE UI |

### Extraction Opportunities
- `<StatusBadge>` — duplicated concept; use generation-specific badge variant.
- `<DocumentSection section>` — the paragraph classifier ([108-136](src/pages/PolicyPreviewPage.tsx#L108-L136)); should consume a structured section model (not string-prefix sniffing). Move classification into `services/generation/engine.ts` and return typed paragraphs.
- `<DocTabs docs active onChange>` ([71-81](src/pages/PolicyPreviewPage.tsx#L71-L81)).
- `<SidebarCard title>{children}</>` — used 4× right sidebar.
- `<TransitionButtons nextSteps onAction />` ([152-165](src/pages/PolicyPreviewPage.tsx#L152-L165)).
- `<EmptyDocsState onCreate />` ([28-41](src/pages/PolicyPreviewPage.tsx#L28-L41)) — shares empty-state pattern with task list pages.
- `useDocumentExport(doc)` hook — wraps `handleExportText`.
- `useDocumentStatusMachine(docs)` hook — `statuses`, `updateStatus`, `nextSteps`.

---

## 10. [SLAReportPage.tsx](src/pages/SLAReportPage.tsx) — 70 lines

### JSX Structure
```
<div>
  <h1>SLA Compliance Report</h1>
  {loading ? <p>Loading...</p> :
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead><tr>{6 × <th style={border:1px solid #ddd, padding:8}/>}</tr></thead>
      <tbody>
        {data.map(row => <tr>{6 × <td inline-style/>}</tr>)}
        {data.length === 0 && <tr><td colSpan={6} style=centered>No data available</td></tr>}
      </tbody>
    </table>}
</div>
```
**Crucially: uses inline `style` objects, zero Tailwind.** Stylistically inconsistent with the rest of the app.

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| `useState + useEffect` raw `fetch` with `localStorage.getItem('token')` auth | [15-28](src/pages/SLAReportPage.tsx#L15-L28) | **LOGIC** (uses `fetch` directly — inconsistent with api.ts interceptor used by other pages) |
| Render | [30-68](src/pages/SLAReportPage.tsx#L30-L68) | PURE UI (but unstyled / barebones) |

### Extraction Opportunities
- Migrate from raw `fetch` to the shared `api` axios instance.
- `<ReportTable columns rows emptyLabel />` — generic, shared with WorkloadReportPage.
- Style with the same design language as DashboardPage (card shell, rounded-2xl table).

---

## 11. [TaskDetailPage.tsx](src/pages/TaskDetailPage.tsx) — 464 lines  **[SECOND HIGHEST REFACTOR VALUE]**

### JSX Structure
```
<div data-testid="task-detail-page">
  <button Back/>
  {msg && <toast>}

  <div className="flex items-start justify-between mb-6">        // Title row
    <div><h2>{title}</h2><p mono>ID: {tsi_id}</p></div>
    <StatusPill/>
  </div>

  <div className="grid grid-cols-[1fr_280px] gap-8">
    <div>                                                        // LEFT column
      <div className="flex gap-1.5 mb-6 p-1 rounded-xl" bg="#F1F5F9">  // Tab bar
        {['info','research','review'].map(t => <button active-vs-inactive/>)}
      </div>

      {tab === 'info' && (                                       // Info tab
        <div className="space-y-6">
          <Card title="Thông tin cơ bản">
            <div className="grid grid-cols-2 gap-y-4 gap-x-8">
              <Field Order ID/> <Field Title/> <Field Priority/> <Field Status/>
              <Field Assigned To>{isAdmin + emps ? <select reassign/> : <span/>}</Field>
              <Field Created/>
            </div>
            {filters.length > 0 && <div className="flex flex-wrap gap-1.5 border-t">{filters.map(chip)}</div>}
          </Card>
          {isLF240 && <Card title="Thông tin bổ sung" action={<Edit-btn/>}>        // LF240 metadata grid
            <div className="grid grid-cols-2 gap-4">
              {6 fields × (editingMeta ? <input/> : <p/>)}
            </div>
            {editingMeta && <Save/Cancel row/>}
          </Card>}
          <Card title={`Tài liệu (${count})`}>
            {docs.map(doc => <doc-row file-icon + name + uploader + View/Delete/>)}
            // Empty: <p>Chưa có tài liệu nào.</p>
          </Card>
        </div>
      )}

      {tab === 'research' && (                                   // Research tab
        <div className="space-y-6">
          <Card title="Tiến trình Agent" subtitle>
            {sources.map(s => <row dot + name + ok|not-found/>)}
          </Card>
          {isAdmin && <Card title="Chi tiết tiến trình">
            {progress.map(l1 => <div>                            // L1 → L2 → L3 recursive tree
              <header l1-name + status-pill/>
              {l1.children.map(l2 => <div ml-5>
                <p l2-name/>
                {l2.children.map(l3 => <div>
                  <row l3 with editable select+input+save if admin and prevDone/>
                  {l3.ai_review && <AI-toggle verdict+score + expanded-panel/>}
                  {isAdmin && SUBMITTED && !ai_review && <Run-AI-Review btn/>}
                </div>)}
              </div>)}
            </div>)}
          </Card>}
          <Card title="Phân tích Case">
            {aiResult ? <verdict+score+summary+checklist/> : <placeholder/>}
          </Card>
        </div>
      )}

      {tab === 'review' && (                                     // Review tab (event log)
        <Card title={`Lịch sử hoạt động (${events.length})`}>
          {events.map(ev => <row dot + event_type + emp_id + data + timestamp/>)}
        </Card>
      )}
    </div>

    <div className="space-y-5">                                  // RIGHT sidebar
      <Card><ScoreRing score={overallScore}/></Card>
      <Card><meta-rows Loại/Người tạo/Ngày tạo/Số lần chạy/></Card>
      {tsi?.status !== 'COMPLETED' && activeL3 && <Card>
        <Tải tài liệu btn/>
        <AI Check btn/>
        {activeL3.status === 'REJECTED' ? <Gửi lại/> : <Gửi duyệt/>}
        {SUBMITTED|PENDING_REVIEW && <Thông báo reviewer/>}
        {isAdmin && hasRejected && <Trả lại/>}
      </Card>}
    </div>
  </div>

  {showUpload && <UploadPanel/>}                                 // Inline dropzone (not a modal)
  {sendBackModal && <fixed inset-0 bg-black/30 modal>
    <header + body + rejected-steps list + <textarea note/> + Cancel/Confirm/>
  </>}
</div>

// Defined in same file:
function ScoreRing({ score, size })  // 2 SVG circles + center text
function Card({ title, subtitle, testId, action, children })
function Field({ label, value, mono, children })
```

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| `ScoreRing` — SVG donut chart | [43-60](src/pages/TaskDetailPage.tsx#L43-L60) | **PURE UI** (already extractable) |
| `Card` | [443-455](src/pages/TaskDetailPage.tsx#L443-L455) | **PURE UI** |
| `Field` | [457-464](src/pages/TaskDetailPage.tsx#L457-L464) | **PURE UI** |
| `STATUS_STYLE` adapter | [20-23](src/pages/TaskDetailPage.tsx#L20-L23) | Pure fn |
| `resolveFileUrl` — gs:// vs http vs /api path rewriter | [27-34](src/pages/TaskDetailPage.tsx#L27-L34) | **LOGIC** (backend-URL handling) |
| `findActiveL3` — tree search for "current step" | [36-40](src/pages/TaskDetailPage.tsx#L36-L40) | LOGIC (derived) |
| 25+ `useState` hooks | [70-94](src/pages/TaskDetailPage.tsx#L70-L94) | **LOGIC** (massive local state) |
| `fetchTask` — recursive parent-task walk + metadata fetch + assignees fetch | [97-108](src/pages/TaskDetailPage.tsx#L97-L108) | **LOGIC** (complex) |
| `act(fn)` wrapper — scroll-preserving re-fetch | [119](src/pages/TaskDetailPage.tsx#L119) | LOGIC (cross-cutting helper) |
| Action handlers: `handleInlineAction`, `handleSubmit`, `handleResubmit`, `handleSendBack`, `handleNotify`, `handleUpload`, `handleDeleteDoc`, `handleFileSelect`, `handleAiCheck`, `triggerAi`, `saveMeta`, `reassign` | [121-162](src/pages/TaskDetailPage.tsx#L121-L162) | **LOGIC** (12 separate mutation handlers) |
| `overallScore` and `sources` derivations | [165-166](src/pages/TaskDetailPage.tsx#L165-L166) | LOGIC |
| Loading / error early returns | [169-177](src/pages/TaskDetailPage.tsx#L169-L177) | MIXED |
| Back button + toast | [184-195](src/pages/TaskDetailPage.tsx#L184-L195) | PURE UI (toast is `msg`-driven) |
| Title row | [198-204](src/pages/TaskDetailPage.tsx#L198-L204) | PURE UI |
| Tab bar | [211-222](src/pages/TaskDetailPage.tsx#L211-L222) | PURE UI |
| Info tab — basic card | [227-249](src/pages/TaskDetailPage.tsx#L227-L249) | MIXED — Assigned-To select triggers `reassign()` |
| Info tab — LF240 metadata | [252-265](src/pages/TaskDetailPage.tsx#L252-L265) | MIXED — edit/save flow |
| Info tab — documents list | [268-283](src/pages/TaskDetailPage.tsx#L268-L283) | MIXED — Delete button calls `handleDeleteDoc` |
| Research tab — progress tree (admin) | [300-349](src/pages/TaskDetailPage.tsx#L300-L349) | **MIXED** (dense) — inline editability, AI toggle state, triggerAi button, inline review-state updates, `prevDone` gating |
| Research tab — AI result | [352-360](src/pages/TaskDetailPage.tsx#L352-L360) | PURE UI |
| Review tab — event log | [365-375](src/pages/TaskDetailPage.tsx#L365-L375) | PURE UI |
| Right sidebar — score, meta, actions | [378-404](src/pages/TaskDetailPage.tsx#L378-L404) | MIXED — all action buttons wired to handlers |
| Upload panel | [408-422](src/pages/TaskDetailPage.tsx#L408-L422) | MIXED — `fileRef`, `handleFileSelect`, inputs |
| Send-back modal | [425-437](src/pages/TaskDetailPage.tsx#L425-L437) | MIXED — IIFE at [431](src/pages/TaskDetailPage.tsx#L431) collects rejected L3s inline in JSX |

### Extraction Opportunities
1. **`<ScoreRing>`** ([43-60](src/pages/TaskDetailPage.tsx#L43-L60)) — already pure, hoist to `components/ui/ScoreRing.tsx`.
2. **`<Card>`**, **`<Field>`** ([443-464](src/pages/TaskDetailPage.tsx#L443-L464)) — hoist; also useful in CreateTaskPage's confirmation step.
3. **`<TabBar tabs active onChange>`** ([211-222](src/pages/TaskDetailPage.tsx#L211-L222)).
4. **`<InfoTab task isAdmin emps meta onReassign onSaveMeta editingMeta>`** — whole info tab.
5. **`<ProgressTree nodes isAdmin reviewState onReview onRunAi expandedAi setExpandedAi>`** ([302-348](src/pages/TaskDetailPage.tsx#L302-L348)) — biggest extraction target. This renders a recursive 3-level tree with inline admin controls; it should be a recursive `<ProgressNode>` component with a clear prop surface.
6. **`<DocumentList docs onDelete resolveUrl canDelete>`** ([268-283](src/pages/TaskDetailPage.tsx#L268-L283)).
7. **`<EventLog events>`** ([366-374](src/pages/TaskDetailPage.tsx#L366-L374)).
8. **`<UploadPanel open onClose onUpload fileRef accept>`** ([408-422](src/pages/TaskDetailPage.tsx#L408-L422)) — shares dropzone markup with CreateTaskPage.
9. **`<SendBackModal open onClose onConfirm progress note setNote submitting>`** ([425-437](src/pages/TaskDetailPage.tsx#L425-L437)). Generic `<Modal>` shell first (overlay + esc + click-outside), then compose.
10. **`<Toast message onDismiss variant>`** ([190-195](src/pages/TaskDetailPage.tsx#L190-L195)) — error/success strip.
11. **`<AiReviewPill verdict score expanded onToggle checklist summary>`** ([330-336](src/pages/TaskDetailPage.tsx#L330-L336)).
12. **`useTaskDetail(id)` hook** — wraps `fetchTask` + parent-resolution + metadata + emps.
13. **`useTaskActions(id, refetch)` hook** — collects the 12 mutation handlers into one place; components receive a typed action surface.

After extraction, the page component becomes a thin composition (~100 lines) that wires hook state into presentational children.

---

## 12. [WorkloadReportPage.tsx](src/pages/WorkloadReportPage.tsx) — 66 lines

**Near-identical shape to SLAReportPage** (raw `fetch`, inline styles, plain table). Differences: 5 columns, endpoint `/api/legal/reports/workload`.

### Pure UI vs Business Logic
| Piece | Lines | Classification |
|---|---|---|
| State + fetch | [12-26](src/pages/WorkloadReportPage.tsx#L12-L26) | LOGIC |
| Render | [28-65](src/pages/WorkloadReportPage.tsx#L28-L65) | PURE UI (unstyled) |

### Extraction Opportunities
- Merge with SLAReportPage into a single `<ReportPage title endpoint columns rowKey />` config-driven component. The entire two files collapse to one ~30-line composition each.
- Migrate to `api` axios instance.
- Apply consistent design-system styling.

---

# Cross-Page Summary

## Duplicate / Near-Duplicate Components

| Component | Appears in |
|---|---|
| `StatusBadge` | [DashboardPage:27-35](src/pages/DashboardPage.tsx#L27-L35), [MyTasksPage:16-24](src/pages/MyTasksPage.tsx#L16-L24), [PolicyPreviewPage:7-15](src/pages/PolicyPreviewPage.tsx#L7-L15) (generation variant), TaskDetailPage uses `STATUS_STYLE` inline |
| `TypeBadge` | [DashboardPage:37-45](src/pages/DashboardPage.tsx#L37-L45), [MyTasksPage:26-34](src/pages/MyTasksPage.tsx#L26-L34) — **exact duplicate** |
| Offline banner (amber) | [DashboardPage:112-118](src/pages/DashboardPage.tsx#L112-L118), [MyTasksPage:83-88](src/pages/MyTasksPage.tsx#L83-L88) — **exact duplicate** |
| Empty "no tasks" state (folder-plus icon) | [DashboardPage:191-199](src/pages/DashboardPage.tsx#L191-L199), [MyTasksPage:143-149](src/pages/MyTasksPage.tsx#L143-L149) — **exact duplicate** |
| Search input w/ inline SVG | DashboardPage, MyTasksPage |
| Loading spinner (5w × 5h indigo ring) | DashboardPage, MyTasksPage, TaskDetailPage, LoginPage (4w variant), PolicyPreviewPage (via empty state) |
| File dropzone (dashed border + icon + tap-to-upload) | CreateTaskPage (4×), TaskDetailPage upload panel |
| Repeater input (list + "x" remove + "+ Thêm" add) | CreateTaskPage (5×) |
| Alert/error banner | CreateTaskPage, LoginPage, TaskDetailPage toast |
| Tag/chip pill | ConfigTDTPage (gray), ConfigTRTPage (blue), TaskDetailPage filters, PolicyPreviewPage (AI badge) |
| Raw table w/ inline styles | SLAReportPage, WorkloadReportPage |

## Common Shell Patterns

1. **ConfigPage shell**: header h2 + loading `<div className="text-gray-500">Loading…</div>` + `<div className="bg-white rounded-lg shadow">` + empty-state paragraph. Repeated verbatim in all 4 Config pages.
2. **Task-list card shell**: `<div className="bg-white rounded-2xl" border><toolbar h=14 px-6 border-b/><table/></div>` — DashboardPage and MyTasksPage.
3. **Sidebar card**: `<div className="bg-white rounded-2xl" border><label+value/></div>` — PolicyPreviewPage (4×), TaskDetailPage (3×).

## Pages Ranked by Business-Logic Density

| Rank | Page | Lines | Handlers / hooks | Why it's dense |
|---|---|---|---|---|
| 1 | CreateTaskPage | 659 | 29 `useState`, 1 `useEffect`, `handleSubmit` with 4 branches + offline cache | 4 form variants + doc-generation engine + navigation + offline fallback all in one |
| 2 | TaskDetailPage | 464 | 25+ `useState`, 3 `useEffect`, 12 mutation handlers, 2 derivations, recursive tree render with inline controls | Central workflow page with upload, review, AI, reassign, send-back, metadata, events |
| 3 | DashboardPage | 235 | 6 `useState`, 2 `useEffect`, header injection via `setHeader`, client-side filtering | Stats + filtered task list + offline cache |
| 4 | MyTasksPage | 207 | 7 `useState`, 1 `useEffect` deps=5 | Paginated fetch + filter reset side effects |
| 5 | PolicyPreviewPage | 199 | 3 `useState`, 1 `useEffect`, 6 `nextSteps` derivations, status-machine transition guards | Document state machine + export |
| 6 | LoginPage | 152 | 5 `useState`, 1 ref, poll-init effect, Google SDK, offline dev fallback | Auth coupling (unavoidable) |
| 7 | ConfigFiltersPage | 81 | fetch + group-by | Mostly UI; group-by is trivial logic |
| 8 | WorkloadReportPage / SLAReportPage | 66-70 | fetch + table | Mostly UI but inconsistent styling |
| 9 | ConfigTDTPage / ConfigTRTPage / ConfigTSTPage | 66-68 | fetch | Very thin |

## Pages That Are Already Mostly Pure UI

- **ConfigTSTPage** — only state is fetch + local `expanded` per node. The `TreeItem` is a clean recursive component.
- **ConfigTDTPage / ConfigTRTPage** — single fetch effect, static table.
- **ConfigFiltersPage** — single fetch + trivial group-by.
- **SLAReportPage / WorkloadReportPage** — single fetch + table, but need styling modernisation.

## Recommended Phasing

**Phase 1 — Promote already-pure in-file helpers to `src/components/ui/`**
- `Card`, `Field`, `ScoreRing` from TaskDetailPage
- `Stepper`, `Label`, `SectionTitle`, `BasicInfoGrid` from CreateTaskPage
- `TreeItem` from ConfigTSTPage (generalise the node shape)

**Phase 2 — Extract duplicated primitives**
- `StatusBadge`, `TypeBadge`, `OfflineBanner`, `LoadingSpinner`, `SearchInput`, `ChipBadge`, `AlertBanner`, `EmptyState`, `FileDropzone`, `RepeaterInput`, `Modal`, `Toast`

**Phase 3 — Consolidate table/list shells**
- `<TaskTable isAdmin>` for DashboardPage + MyTasksPage rows.
- `<ReportTable>` for SLAReportPage + WorkloadReportPage.
- `<SimpleConfigTable>` for ConfigTDTPage + ConfigTRTPage (+ ConfigFiltersPage as grouped variant).

**Phase 4 — Decompose the two giants**
- **CreateTaskPage**: split into `<CheckTypeSelector>`, `<TrademarkForm>`, `<CopyrightForm>`, `<PrivacyPolicyForm>`, `<TermsOfUseForm>`, `<ConfirmationStep>`, `<FormFooterNav>`; extract `useCreateTaskSubmit()` hook.
- **TaskDetailPage**: split into `<InfoTab>`, `<ResearchTab>`, `<ReviewTab>`, `<TaskSidebar>`, `<ProgressTree>` (recursive `<ProgressNode>`), `<UploadPanel>`, `<SendBackModal>`; extract `useTaskDetail(id)` and `useTaskActions(id)` hooks.

**Phase 5 — Logic cleanup (not strictly UI-refactor, but surfaced by the above)**
- Replace raw `fetch` with `api` in SLAReportPage/WorkloadReportPage.
- Move `STAT_ICONS` and `checkTypeIcons` into one `config/ui.ts` icon registry.
- Push PolicyPreview's string-prefix paragraph classifier into the generation engine's data model.
- Normalise task shapes in `services/api.ts` so MyTasksPage's `taskId || tsi_id || id`-style adapters vanish.
