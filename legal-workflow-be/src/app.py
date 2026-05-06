"""FastAPI application initialization."""

import os
from pathlib import Path
from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from src.config.settings import settings
from src.common.response import send_success
from src.auth.dependencies import get_current_user, require_roles


def create_app() -> FastAPI:
    """Create and configure FastAPI application."""
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
    )

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # --- Startup: init DB + seed data ---
    @app.on_event("startup")
    async def startup():
        _DEV_SECRET = "legal-workflow-dev-secret-key-change-in-production"
        assert settings.JWT_SECRET_KEY != _DEV_SECRET, (
            "JWT_SECRET_KEY is still the insecure default. Set JWT_SECRET_KEY in .env before deploying."
        )

        from src.config.database import init_db, table_has_data
        init_db()

        # Only seed if tables are empty (data persists in SQLite)
        if not table_has_data("tst"):
            from src.seeds.seed_tst import seed_all as seed_tst
            seed_tst()
            from src.seeds.seed_tnt import seed_all as seed_tnt
            seed_tnt()
            from src.seeds.seed_emp import seed_all as seed_emp
            seed_emp()
            from src.seeds.seed_tst_trt import seed_all as seed_tst_trt
            seed_tst_trt()
            from src.seeds.seed_tri import seed_all as seed_tri
            seed_tri()
            from src.seeds.seed_plg import seed_all as seed_plg
            seed_plg()
            from src.seeds.seed_clg import seed_all as seed_clg
            seed_clg()
            from src.seeds.seed_arl import seed_all as seed_arl
            seed_arl()
            from src.seeds.seed_lf210_config import seed_all as seed_lf210_config
            seed_lf210_config()
            from src.seeds.seed_lf220_config import seed_all as seed_lf220_config
            seed_lf220_config()
            from src.seeds.seed_lf230_config import seed_all as seed_lf230_config
            seed_lf230_config()
            from src.seeds.seed_lf240_config import seed_all as seed_lf240_config
            seed_lf240_config()
            from src.seeds.seed_lf410_config import seed_all as seed_lf410_config
            seed_lf410_config()
            from src.seeds.seed_vgt import seed_all as seed_vgt
            seed_vgt()
            from src.seeds.seed_vgt_config import seed_all as seed_vgt_config
            seed_vgt_config()
            from src.seeds.seed_tst_manager_context import seed_all as seed_tst_manager_context
            seed_tst_manager_context()
            from src.seeds.seed_demo_lf410 import seed_all as seed_demo_lf410
            seed_demo_lf410()
            print("[STARTUP] Seed data loaded into SQLite (including LF410 demo tasks)")
        else:
            print("[STARTUP] SQLite database already has data, skipping seed")

    # Health check (public)
    @app.get("/api/health")
    async def health_check():
        return send_success(
            data={"version": settings.APP_VERSION},
            message="OK",
        )

    # --- Test routes (for auth testing, will be removed later) ---

    @app.get("/api/test/protected", include_in_schema=False)
    async def test_protected(request: Request, user: dict = Depends(get_current_user)):
        return send_success(data=user)

    @app.get("/api/test/admin-only", include_in_schema=False)
    async def test_admin_only(request: Request, user: dict = Depends(require_roles(["ADMIN"]))):
        return send_success(data=user)

    @app.get("/api/test/manager-or-admin", include_in_schema=False)
    async def test_manager_or_admin(
        request: Request,
        user: dict = Depends(require_roles(["ADMIN", "LEGAL_MANAGER"])),
    ):
        return send_success(data=user)

    # --- Register routers ---
    from src.modules.tst.router import router as tst_router
    from src.modules.tnt.router import router as tnt_router
    from src.modules.tdt.router import router as tdt_router
    from src.modules.tdtp.router import router as tdtp_router
    from src.modules.trt.router import router as trt_router
    from src.modules.arl.router import router as arl_router
    from src.modules.plg.router import router as plg_router
    from src.modules.clg.router import router as clg_router
    from src.modules.filters.router import router as filters_router
    from src.modules.emp.router import router as emp_router
    from src.modules.tsi.router import router as tsi_router
    from src.modules.tsev.router import router as tsev_router
    from src.modules.tri.router import router as tri_router
    from src.modules.tdi.router import router as tdi_router
    from src.modules.tsi.my_tasks_router import router as my_tasks_router
    from src.modules.dashboard.router import router as dashboard_router
    from src.modules.reports.router import router as reports_router
    from src.modules.ai_review.router import router as ai_review_router
    from src.modules.sec.router import router as sec_router
    from src.modules.notification.router import router as notify_router
    from src.modules.wrp.router import router as wrp_router
    from src.modules.vgt.router import router as vgt_router
    from src.modules.legal.router import router as legal_router
    from src.modules.manager_triage.router import router as manager_triage_router
    from src.modules.legal.kanban_router import router as kanban_router
    from src.modules.discord.router import router as discord_router
    from src.modules.trademark.router import router as trademark_router

    app.include_router(tst_router)
    app.include_router(tnt_router)
    app.include_router(tdt_router)
    app.include_router(tdtp_router)
    app.include_router(trt_router)
    app.include_router(arl_router)
    app.include_router(plg_router)
    app.include_router(clg_router)
    app.include_router(vgt_router)
    app.include_router(filters_router)
    app.include_router(emp_router)
    app.include_router(tsi_router)
    app.include_router(tsev_router)
    app.include_router(tri_router)
    app.include_router(tdi_router)
    app.include_router(my_tasks_router)
    app.include_router(dashboard_router)
    app.include_router(reports_router)
    app.include_router(ai_review_router)
    app.include_router(sec_router)
    app.include_router(notify_router)
    app.include_router(legal_router)  # Before wrp_router: /weekly/draft must match before /weekly/{wrp_id}
    app.include_router(manager_triage_router)
    app.include_router(kanban_router)
    app.include_router(wrp_router)
    app.include_router(discord_router)
    app.include_router(trademark_router)

    # --- Serve FE static build (if available) ---
    fe_dist = os.environ.get("FE_DIST_PATH", "")
    if fe_dist and Path(fe_dist).is_dir():
        app.mount("/assets", StaticFiles(directory=str(Path(fe_dist) / "assets")), name="fe-assets")

        @app.get("/{full_path:path}")
        async def serve_spa(full_path: str):
            """Serve SPA index.html for all non-API routes."""
            file_path = Path(fe_dist) / full_path
            if file_path.is_file():
                return FileResponse(str(file_path))
            return FileResponse(str(Path(fe_dist) / "index.html"))

    return app


app = create_app()
