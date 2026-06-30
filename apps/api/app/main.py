from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import ContentRequest, PipelineRequest, PublishRequest
from app.services import analytics, generate_content, get_sources, ops_config, publish_mock, run_pipeline

app = FastAPI(title="Immigration Content Ops API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "status": "ok",
        "service": "移民法规内容中台 API",
        "message": "后端已启动。前端请打开 http://localhost:3000，API 文档请打开 /docs。",
        "endpoints": [
            "/api/health",
            "/api/sources",
            "/api/pipeline/run",
            "/api/content/generate",
            "/api/publish/mock",
            "/api/analytics",
            "/api/ops-config",
            "/docs",
        ],
    }


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/sources")
def sources():
    return get_sources()


@app.post("/api/pipeline/run")
def pipeline_run(request: PipelineRequest):
    return run_pipeline(request)


@app.post("/api/content/generate")
def content_generate(request: ContentRequest):
    return generate_content(request)


@app.post("/api/publish/mock")
def publish(request: PublishRequest):
    return publish_mock(request)


@app.get("/api/analytics")
def get_analytics():
    return analytics()


@app.get("/api/ops-config")
def get_ops_config():
    return ops_config()
