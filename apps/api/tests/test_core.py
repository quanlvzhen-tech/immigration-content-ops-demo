from fastapi.testclient import TestClient

from app.main import app
from app.llm import ContentDraft, MockLLMProvider
from app.rag import KnowledgeBase
from app.schemas import ContentRequest


def test_mock_llm_provider_returns_structured_content():
    provider = MockLLMProvider()
    draft = provider.generate(
        ContentRequest(topic="新加坡 MAS 家办监管更新", channel="wechat", audience="高净值家庭"),
        context=["MAS 更新了单一家族办公室反洗钱要求。"],
    )

    assert isinstance(draft, ContentDraft)
    assert draft.title
    assert "新加坡" in draft.body
    assert draft.channel == "wechat"
    assert draft.risk_notes
    assert draft.sources


def test_knowledge_base_retrieves_relevant_sources():
    kb = KnowledgeBase.from_sample_sources()

    mas_results = kb.search("新加坡 MAS 家族办公室 法规", limit=2)
    canada_results = kb.search("加拿大 移民 投资身份", limit=2)

    assert mas_results[0].country == "新加坡"
    assert "MAS" in mas_results[0].source_name
    assert canada_results[0].country == "加拿大"


def test_pipeline_run_completes_full_demo_flow():
    client = TestClient(app)

    response = client.post("/api/pipeline/run", json={"topic": "新加坡 MAS 家办监管更新"})

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "completed"
    assert [step["status"] for step in payload["steps"]] == ["completed"] * 7
    assert len(payload["drafts"]) == 3
    assert payload["publish_records"][0]["status"] == "published"


def test_generate_content_returns_channel_specific_draft():
    client = TestClient(app)

    response = client.post(
        "/api/content/generate",
        json={"topic": "加拿大移民政策更新", "channel": "xiaohongshu", "audience": "准备出海家庭"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["channel"] == "xiaohongshu"
    assert payload["title"]
    assert len(payload["sources"]) >= 1


def test_mock_publish_updates_analytics():
    client = TestClient(app)

    publish_response = client.post(
        "/api/publish/mock",
        json={
            "channel": "crm",
            "title": "投资身份规划跟进提醒",
            "body": "这是一条给销售团队的跟进话术。",
            "audience": "销售顾问",
            "risk_notes": ["仅作信息提示"],
            "sources": ["sample"],
            "platform_advice": "同步到 Work Buddy",
        },
    )
    analytics_response = client.get("/api/analytics")

    assert publish_response.status_code == 200
    assert publish_response.json()["status"] == "published"
    assert analytics_response.status_code == 200
    assert analytics_response.json()["totals"]["published"] >= 1


def test_ops_config_describes_business_workflow():
    client = TestClient(app)

    response = client.get("/api/ops-config")

    assert response.status_code == 200
    payload = response.json()
    modules = {item["name"] for item in payload["workflow_modules"]}
    model_names = {item["name"] for item in payload["model_stack"]}
    integration_names = {item["name"] for item in payload["integrations"]}

    assert {"法规雷达", "RAG证据库", "内容生成", "合规审核", "线索CRM"}.issubset(modules)
    assert {"DeepSeek", "Claude", "Gemini", "GPT", "Midjourney"}.issubset(model_names)
    assert {"Work Buddy / CRM", "小红书", "微信公众号"}.issubset(integration_names)


def test_root_endpoint_explains_backend_entrypoints():
    client = TestClient(app)

    response = client.get("/")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert "/api/health" in payload["endpoints"]
    assert "/docs" in payload["endpoints"]
