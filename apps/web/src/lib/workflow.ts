import type { Analytics, Channel, DashboardState, PipelineResult, RegulationSource } from "./types";

const channels: Channel[] = ["xiaohongshu", "wechat", "crm"];

export const sampleSources: RegulationSource[] = [
  {
    id: "sg-mas-family-office-aml-2026",
    country: "新加坡",
    source_name: "MAS Regulatory Updates",
    title: "新加坡 MAS 强化单一家族办公室反洗钱审查",
    summary: "强调资金来源、受益人识别和持续监控，家办与身份规划项目需要更透明的材料链路。",
    url: "https://www.mas.gov.sg/",
    published_at: "2026-06-20",
    risk_level: "high",
    tags: ["MAS", "家族办公室", "反洗钱", "身份规划"],
  },
  {
    id: "ca-investor-pathway-2026",
    country: "加拿大",
    source_name: "IRCC Program Delivery Updates",
    title: "加拿大更新创业与投资类申请材料核验口径",
    summary: "投资类和创业类路径更重视资金证明、商业计划真实性与持续经营证据。",
    url: "https://www.canada.ca/en/immigration-refugees-citizenship.html",
    published_at: "2026-06-12",
    risk_level: "medium",
    tags: ["加拿大", "投资身份", "创业签证"],
  },
  {
    id: "us-eb5-integrity-2026",
    country: "美国",
    source_name: "USCIS EB-5 Resources",
    title: "美国 EB-5 区域中心合规披露要求更新",
    summary: "区域中心项目需提高资金路径、项目披露和投资人风险提示的透明度。",
    url: "https://www.uscis.gov/",
    published_at: "2026-06-08",
    risk_level: "medium",
    tags: ["美国", "EB-5", "投资移民"],
  },
];

export function buildDemoFallback(topic: string): PipelineResult {
  const steps = [
    ["fetch", "法规抓取", "读取 MAS/IRCC/USCIS 公开更新与内置样例"],
    ["clean", "解析清洗", "抽取国家、监管机构、风险等级和引用链接"],
    ["embed", "知识抽取", "写入本地检索索引，生成可追溯上下文"],
    ["retrieve", "RAG检索", `围绕「${topic}」召回法规片段`],
    ["generate", "内容生成", "生成小红书、公众号、CRM 三类内容"],
    ["review", "质检审核", "补充风险提示，过滤收益承诺和办理承诺"],
    ["publish", "入库发布", "同步到模拟发布队列和数据复盘"],
  ] as const;

  const drafts = channels.map((channel) => ({
    channel,
    title:
      channel === "xiaohongshu"
        ? `${topic}：出海家庭要先看这3点`
        : channel === "wechat"
          ? `${topic}解读：身份规划进入合规精细化阶段`
          : `${topic}客户跟进话术`,
    body:
      channel === "crm"
        ? "先确认客户资产所在地、家庭成员规划和时间窗口，再解释最新监管变化对路径选择与材料准备的影响。"
        : `${topic}释放出一个明确变化：海外身份规划不再只拼路径速度，而是拼资金来源、税务协同、后续维护和信息披露。`,
    audience: channel === "crm" ? "销售顾问" : "准备做海外身份规划的家庭",
    risk_notes: ["不承诺身份申请结果", "不构成投资、税务或法律意见", "引用需回到官方来源复核"],
    sources: ["MAS Regulatory Updates", "IRCC Program Delivery Updates"],
    platform_advice:
      channel === "xiaohongshu"
        ? "用收藏型标题、三点清单和评论区问题收集线索。"
        : channel === "wechat"
          ? "用背景、变化、影响、行动建议和风险提示组织长文。"
          : "同步到 Work Buddy/CRM，触发顾问跟进任务。",
  }));

  return {
    status: "completed",
    steps: steps.map(([key, name, detail]) => ({ key, name, detail, status: "completed" })),
    drafts,
    publish_records: drafts.map((draft, index) => ({
      id: `mock-${draft.channel}`,
      channel: draft.channel,
      title: draft.title,
      status: "published",
      published_at: new Date(Date.UTC(2026, 5, 30, 12, index)).toISOString(),
      metrics: {
        views: [11840, 9060, 6200][index],
        interactions: [680, 430, 210][index],
        followers: [58, 31, 12][index],
        leads: [24, 18, 36][index],
      },
    })),
  };
}

export function mergePipelineResult(result: PipelineResult): DashboardState {
  return {
    pipelineStatus: result.status,
    steps: result.steps,
    drafts: result.drafts,
    activeDraft: result.drafts[0] ?? null,
    publishQueue: result.publish_records,
  };
}

export const fallbackAnalytics: Analytics = {
  totals: {
    published: 3,
    views: 27100,
    interactions: 1320,
    leads: 78,
  },
  channels: {
    xiaohongshu: 1,
    wechat: 1,
    crm: 1,
  },
  prompt_suggestions: [
    "标题保留国家和监管机构关键词，提升收藏与搜索匹配。",
    "正文固定加入资金来源、税务协同、后续维护三类风险提示。",
    "CRM 话术先问家庭结构和时间窗口，再给路径建议。",
  ],
};
