from typing import Literal

from pydantic import BaseModel, Field


Channel = Literal["xiaohongshu", "wechat", "crm"]


class RegulationSource(BaseModel):
    id: str
    country: str
    source_name: str
    title: str
    summary: str
    url: str
    published_at: str
    risk_level: Literal["low", "medium", "high"]
    tags: list[str]


class ContentRequest(BaseModel):
    topic: str = Field(min_length=2)
    channel: Channel = "wechat"
    audience: str = "准备做海外身份规划的家庭"


class PipelineRequest(BaseModel):
    topic: str = Field(default="新加坡 MAS 家办监管更新", min_length=2)


class PipelineStep(BaseModel):
    key: str
    name: str
    status: Literal["pending", "running", "completed", "failed"]
    detail: str


class PublishRequest(BaseModel):
    channel: Channel
    title: str
    body: str
    audience: str
    risk_notes: list[str]
    sources: list[str]
    platform_advice: str


class PublishRecord(BaseModel):
    id: str
    channel: Channel
    title: str
    status: Literal["queued", "published"]
    published_at: str
    metrics: dict[str, int | float]

