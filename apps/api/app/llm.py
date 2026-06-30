from __future__ import annotations

import json
import os
from typing import Protocol

import httpx
from pydantic import BaseModel

from app.schemas import ContentRequest


class ContentDraft(BaseModel):
    channel: str
    title: str
    body: str
    audience: str
    risk_notes: list[str]
    sources: list[str]
    platform_advice: str


class LLMProvider(Protocol):
    def generate(self, request: ContentRequest, context: list[str]) -> ContentDraft:
        ...


class MockLLMProvider:
    def generate(self, request: ContentRequest, context: list[str]) -> ContentDraft:
        topic = request.topic
        channel_copy = {
            "xiaohongshu": (
                f"{topic}：出海家庭需要先看这 3 点",
                "别只看身份方案名称，更要看监管口径、资金来源证明和后续维护成本。\n\n"
                f"这次更新的核心信号是：{context[0] if context else topic}\n\n"
                "适合收藏给正在做身份规划、家办配置和全球资产安排的家庭。",
                "用短标题、清单和收藏导向表达，避免承诺收益或办理结果。",
            ),
            "wechat": (
                f"{topic}解读：身份规划进入合规精细化阶段",
                f"{topic}说明，海外身份规划已经从路径选择转向合规运营。客户需要同时关注申请材料、资金路径、税务协同和后续维护。",
                "适合公众号长文，结构为背景、变化、影响、行动建议和风险提示。",
            ),
            "crm": (
                f"{topic}客户跟进话术",
                "建议先询问客户目前的资产所在地、家庭成员规划和时间窗口，再根据最新法规解释可行路径与材料准备重点。",
                "同步到 Work Buddy/CRM，作为市场线索分层和销售跟进提醒。",
            ),
        }
        title, body, advice = channel_copy[request.channel]
        return ContentDraft(
            channel=request.channel,
            title=title,
            body=body,
            audience=request.audience,
            risk_notes=["不承诺身份申请结果", "不构成投资、税务或法律意见", "需以官方法规和持牌顾问意见为准"],
            sources=context or ["内置样例法规库"],
            platform_advice=advice,
        )


class DeepSeekProvider:
    def __init__(self, api_key: str | None = None, model: str | None = None):
        self.api_key = api_key or os.getenv("DEEPSEEK_API_KEY")
        self.model = model or os.getenv("DEEPSEEK_MODEL", "deepseek-v4-flash")
        self.base_url = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com")

    def generate(self, request: ContentRequest, context: list[str]) -> ContentDraft:
        if not self.api_key:
            return MockLLMProvider().generate(request, context)

        system = (
            "你是海外身份规划公司的AI营销内容技术运营。"
            "请严格输出JSON，字段为 channel,title,body,audience,risk_notes,sources,platform_advice。"
        )
        user = {
            "topic": request.topic,
            "channel": request.channel,
            "audience": request.audience,
            "context": context,
        }
        response = httpx.post(
            f"{self.base_url}/chat/completions",
            headers={"Authorization": f"Bearer {self.api_key}"},
            json={
                "model": self.model,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": json.dumps(user, ensure_ascii=False)},
                ],
                "response_format": {"type": "json_object"},
                "temperature": 0.4,
            },
            timeout=30,
        )
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
        return ContentDraft.model_validate_json(content)
