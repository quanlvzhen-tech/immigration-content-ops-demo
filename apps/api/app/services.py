from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.llm import ContentDraft, DeepSeekProvider, LLMProvider
from app.rag import KnowledgeBase
from app.schemas import ContentRequest, PipelineRequest, PipelineStep, PublishRecord, PublishRequest


PUBLISH_RECORDS: list[PublishRecord] = []


def get_sources():
    return KnowledgeBase.from_sample_sources().sources


def generate_content(request: ContentRequest, provider: LLMProvider | None = None) -> ContentDraft:
    kb = KnowledgeBase.from_sample_sources()
    matches = kb.search(request.topic, limit=3)
    context = [f"{item.title}：{item.summary} 来源：{item.source_name}" for item in matches]
    return (provider or DeepSeekProvider()).generate(request, context)


def run_pipeline(request: PipelineRequest) -> dict:
    steps = [
        PipelineStep(key="fetch", name="法规抓取", status="completed", detail="读取公开法规源与内置样例数据"),
        PipelineStep(key="clean", name="解析清洗", status="completed", detail="抽取国家、主题、风险等级和来源链接"),
        PipelineStep(key="embed", name="知识抽取", status="completed", detail="写入本地检索索引"),
        PipelineStep(key="retrieve", name="RAG检索", status="completed", detail=f"围绕「{request.topic}」召回相关法规"),
        PipelineStep(key="generate", name="内容生成", status="completed", detail="生成小红书、公众号、CRM 三种内容"),
        PipelineStep(key="review", name="质检审核", status="completed", detail="补充风险提示与引用来源"),
        PipelineStep(key="publish", name="入库发布", status="completed", detail="写入模拟发布队列"),
    ]
    drafts = [
        generate_content(ContentRequest(topic=request.topic, channel=channel))
        for channel in ["xiaohongshu", "wechat", "crm"]
    ]
    records = [publish_mock(PublishRequest(**draft.model_dump())) for draft in drafts]
    return {"status": "completed", "steps": steps, "drafts": drafts, "publish_records": records}


def publish_mock(request: PublishRequest) -> PublishRecord:
    multiplier = {"xiaohongshu": 1.4, "wechat": 1.1, "crm": 0.8}[request.channel]
    record = PublishRecord(
        id=str(uuid4()),
        channel=request.channel,
        title=request.title,
        status="published",
        published_at=datetime.now(timezone.utc).isoformat(),
        metrics={
            "views": int(8200 * multiplier),
            "interactions": int(420 * multiplier),
            "followers": int(36 * multiplier),
            "leads": int(18 * multiplier),
        },
    )
    PUBLISH_RECORDS.append(record)
    return record


def analytics() -> dict:
    channel_totals = {"xiaohongshu": 0, "wechat": 0, "crm": 0}
    for record in PUBLISH_RECORDS:
        channel_totals[record.channel] += 1
    return {
        "totals": {
            "published": len(PUBLISH_RECORDS),
            "views": sum(int(record.metrics["views"]) for record in PUBLISH_RECORDS),
            "interactions": sum(int(record.metrics["interactions"]) for record in PUBLISH_RECORDS),
            "leads": sum(int(record.metrics["leads"]) for record in PUBLISH_RECORDS),
        },
        "channels": channel_totals,
        "prompt_suggestions": [
            "标题中保留国家/监管机构关键词，提高搜索与收藏意图匹配度。",
            "正文增加资金来源、税务协同、后续维护三类风险提示，降低销售误导风险。",
            "CRM 话术先问家庭结构和时间窗口，再给路径建议，提升线索分层效率。",
        ],
    }


def ops_config() -> dict:
    return {
        "workflow_modules": [
            {"name": "法规雷达", "purpose": "追踪法规更新并标记风险等级"},
            {"name": "RAG证据库", "purpose": "沉淀可引用的法规证据片段"},
            {"name": "内容生成", "purpose": "按渠道输出结构化内容草稿"},
            {"name": "合规审核", "purpose": "扫描敏感措辞和引用缺失"},
            {"name": "线索CRM", "purpose": "把互动信号转成跟进动作"},
        ],
        "model_stack": [
            {"name": "DeepSeek", "role": "主生成模型", "status": "已接入", "strength": "成本友好，中文内容和结构化输出稳定"},
            {"name": "Claude", "role": "长文质检/合规审稿", "status": "可扩展", "strength": "长上下文和风险改写能力强"},
            {"name": "Gemini", "role": "多模态资料理解", "status": "可扩展", "strength": "适合处理图片、网页和长资料"},
            {"name": "GPT", "role": "通用兜底模型", "status": "可扩展", "strength": "生态成熟，函数调用和工具链完整"},
            {"name": "Midjourney", "role": "封面图创意", "status": "设计位", "strength": "适合生成小红书和公众号封面方向"},
        ],
        "integrations": [
            {"name": "Work Buddy / CRM", "payload": "lead_id, draft_id, next_action, risk_notes", "mode": "mock adapter"},
            {"name": "小红书", "payload": "title, body, hashtags, cover_prompt", "mode": "mock adapter"},
            {"name": "微信公众号", "payload": "title, body, source_links, compliance_notes", "mode": "mock adapter"},
        ],
    }
