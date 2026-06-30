"use client";

import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CalendarDays,
  CheckCircle2,
  Database,
  FileText,
  Gauge,
  Globe2,
  Layers3,
  MessageSquareText,
  RefreshCw,
  SearchCheck,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { fetchAnalytics, fetchSources, generateContent, runPipeline } from "@/lib/api";
import type { Analytics, Channel, ContentDraft, PipelineStep, PublishRecord, RegulationSource } from "@/lib/types";
import { buildDemoFallback, fallbackAnalytics, mergePipelineResult, sampleSources } from "@/lib/workflow";

const channelLabel: Record<Channel, string> = {
  xiaohongshu: "小红书",
  wechat: "公众号",
  crm: "Work Buddy / CRM",
};

const riskClass = {
  high: "border-red-200 bg-red-50 text-red-700",
  medium: "border-amber-200 bg-amber-50 text-amber-700",
  low: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export type PageKey =
  | "regulations"
  | "evidence"
  | "pipeline"
  | "topic-factory"
  | "content-factory"
  | "compliance"
  | "calendar"
  | "leads-crm"
  | "analytics"
  | "prompt-lab";

const navItems: { key: PageKey; label: string; href: string; icon: typeof Globe2 }[] = [
  { key: "regulations", label: "法规雷达", href: "/regulations", icon: Globe2 },
  { key: "evidence", label: "RAG证据库", href: "/evidence", icon: SearchCheck },
  { key: "pipeline", label: "Agent流水线", href: "/pipeline", icon: Activity },
  { key: "topic-factory", label: "选题工厂", href: "/topic-factory", icon: Layers3 },
  { key: "content-factory", label: "内容生成", href: "/content-factory", icon: Sparkles },
  { key: "compliance", label: "合规审核", href: "/compliance", icon: ShieldCheck },
  { key: "calendar", label: "发布排期", href: "/calendar", icon: CalendarDays },
  { key: "leads-crm", label: "线索CRM", href: "/leads-crm", icon: Users },
  { key: "analytics", label: "数据复盘", href: "/analytics", icon: Gauge },
  { key: "prompt-lab", label: "Prompt实验室", href: "/prompt-lab", icon: MessageSquareText },
];

const pageCopy: Record<PageKey, { title: string; subtitle: string }> = {
  regulations: {
    title: "法规雷达",
    subtitle: "追踪全球身份规划、投资移民和企业出海相关法规更新，自动标记主题、风险和可用渠道。",
  },
  evidence: {
    title: "RAG证据库",
    subtitle: "把法规更新拆成可检索证据片段，生成内容时强制引用来源，避免模型凭空发挥。",
  },
  pipeline: {
    title: "Agent流水线",
    subtitle: "跑通抓取、清洗、入库、检索、生成、审核、排期和CRM跟进的完整闭环。",
  },
  "topic-factory": {
    title: "选题工厂",
    subtitle: "把一条法规变化拆成小红书、公众号和销售跟进可直接使用的内容 Brief。",
  },
  "content-factory": {
    title: "内容生成",
    subtitle: "按渠道生成标题、正文、受众、风险提示、引用来源和平台适配建议。",
  },
  compliance: {
    title: "合规审核",
    subtitle: "检查收益承诺、申请结果承诺、来源缺失和敏感措辞，输出可执行修改建议。",
  },
  calendar: {
    title: "发布排期",
    subtitle: "把内容草稿排进本周计划，区分平台、负责人、状态和下一步动作。",
  },
  "leads-crm": {
    title: "线索CRM",
    subtitle: "把阅读、收藏、咨询和表单行为转成线索等级与顾问跟进任务。",
  },
  analytics: {
    title: "数据复盘",
    subtitle: "用阅读、互动、涨粉和线索数据定位表现好的主题与渠道。",
  },
  "prompt-lab": {
    title: "Prompt实验室",
    subtitle: "对比不同标题结构、风险提示和行动号召，沉淀下一轮生成策略。",
  },
};

const topicBriefs = [
  {
    title: "新加坡家办监管趋严，身份规划家庭该补哪些材料？",
    source: "MAS / 家族办公室",
    audience: "高净值家庭",
    angle: "材料透明度、资金来源、后续维护",
    channels: ["小红书", "公众号", "CRM"],
  },
  {
    title: "加拿大投资类路径核验升级，创业申请不再只看商业计划书",
    source: "IRCC / 投资与创业",
    audience: "企业主与创业家庭",
    angle: "真实性证据、经营动作、时间窗口",
    channels: ["公众号", "CRM"],
  },
  {
    title: "EB-5 项目披露要求更新，投资人要问清楚哪几个问题？",
    source: "USCIS / EB-5",
    audience: "美元资产配置客户",
    angle: "资金路径、项目披露、风险揭示",
    channels: ["小红书", "公众号"],
  },
];

const evidenceSnippets = [
  { source: "MAS Regulatory Updates", topic: "家族办公室", quote: "强化资金来源、受益人识别和持续监控。", use: "用于家办客户风险提示与材料清单。" },
  { source: "IRCC Program Delivery Updates", topic: "加拿大投资身份", quote: "更重视资金证明、商业计划真实性与持续经营证据。", use: "用于创业和投资客户问诊脚本。" },
  { source: "USCIS EB-5 Resources", topic: "美国 EB-5", quote: "提高资金路径、项目披露和投资人风险提示透明度。", use: "用于公众号深度解读和销售风险说明。" },
];

const complianceItems = [
  { title: "新加坡 MAS 家办监管更新：出海家庭要先看这3点", status: "需修改", risk: "出现“稳妥获批”类表达", fix: "改为“有助于提升材料透明度，实际结果以官方审核为准”。" },
  { title: "加拿大投资身份材料核验升级", status: "通过", risk: "未发现申请结果承诺", fix: "保留官方来源引用，正文末尾补充法律/税务免责声明。" },
  { title: "EB-5 投资人风险清单", status: "需复核", risk: "引用来源不足", fix: "补充 USCIS 链接与项目披露文件说明。" },
];

const calendarItems = [
  { date: "周一 10:30", channel: "小红书", title: "新加坡家办监管3点变化", owner: "内容运营", status: "待审核" },
  { date: "周二 18:00", channel: "公众号", title: "身份规划进入合规精细化阶段", owner: "主编", status: "已排期" },
  { date: "周三 09:30", channel: "CRM", title: "高净值家庭跟进话术", owner: "销售支持", status: "待同步" },
  { date: "周五 16:00", channel: "小红书", title: "EB-5 投资人必问清单", owner: "内容运营", status: "草稿" },
];

const leads = [
  { name: "李先生", segment: "新加坡家办", signal: "收藏2篇 MAS 内容 + 留资", score: 92, next: "顾问24小时内电话沟通资金来源与家庭结构" },
  { name: "Wang Family", segment: "加拿大创业", signal: "公众号阅读完成率86%", score: 78, next: "发送创业路径材料清单和时间线" },
  { name: "陈女士", segment: "EB-5", signal: "点击风险提示并咨询项目披露", score: 73, next: "安排项目尽调资料说明" },
];

const promptExperiments = [
  { name: "A版：监管机构 + 变化 + 行动清单", views: 11840, saves: 412, leads: 24, note: "收藏率最高，适合小红书。" },
  { name: "B版：案例切入 + 风险提示", views: 9060, saves: 266, leads: 18, note: "阅读深度更好，适合公众号。" },
  { name: "C版：客户问题 + 顾问话术", views: 6200, saves: 118, leads: 36, note: "线索转化最高，适合CRM。" },
];

export function DashboardClient({ activePage }: { activePage: PageKey }) {
  const initial = useMemo(() => mergePipelineResult(buildDemoFallback("新加坡 MAS 家办监管更新")), []);
  const [topic, setTopic] = useState("新加坡 MAS 家办监管更新");
  const [sources, setSources] = useState<RegulationSource[]>(sampleSources);
  const [steps, setSteps] = useState<PipelineStep[]>(initial.steps);
  const [drafts, setDrafts] = useState<ContentDraft[]>(initial.drafts);
  const [activeChannel, setActiveChannel] = useState<Channel>("xiaohongshu");
  const [publishQueue, setPublishQueue] = useState<PublishRecord[]>(initial.publishQueue);
  const [analytics, setAnalytics] = useState<Analytics>(fallbackAnalytics);
  const [isRunning, setIsRunning] = useState(false);
  const [lastRun, setLastRun] = useState("离线样例已加载");

  const activeDraft = drafts.find((draft) => draft.channel === activeChannel) ?? drafts[0];
  const currentPage = pageCopy[activePage];
  const complianceRate = Math.round((complianceItems.filter((item) => item.status === "通过").length / complianceItems.length) * 100);

  useEffect(() => {
    void fetchSources().then(setSources);
    void fetchAnalytics().then(setAnalytics);
  }, []);

  async function handleRunPipeline() {
    setIsRunning(true);
    setLastRun("Agent 正在处理法规证据和内容流转");
    try {
      const result = await runPipeline(topic);
      const merged = mergePipelineResult(result);
      setSteps(merged.steps);
      setDrafts(merged.drafts);
      setPublishQueue(merged.publishQueue);
      setActiveChannel(merged.activeDraft?.channel ?? "xiaohongshu");
      setAnalytics(await fetchAnalytics());
      setLastRun("完整闭环已完成");
    } finally {
      setIsRunning(false);
    }
  }

  async function handleGenerate(channel: Channel) {
    setActiveChannel(channel);
    const draft = await generateContent(topic, channel);
    setDrafts((current) => current.map((item) => (item.channel === channel ? draft : item)));
  }

  return (
    <main className="h-screen overflow-hidden bg-white text-zinc-950">
      <div className="grid h-full min-h-0 grid-cols-[248px_minmax(0,1fr)] max-lg:grid-cols-1 max-lg:grid-rows-[112px_minmax(0,1fr)]">
        <aside className="h-full overflow-hidden border-r border-zinc-200 bg-zinc-50 px-5 py-5 max-lg:border-b max-lg:border-r-0 max-lg:px-4 max-lg:py-3">
          <Link href="/regulations" className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-teal-600 text-white max-lg:h-9 max-lg:w-9">
              <Bot size={21} />
            </div>
            <div>
              <div className="text-sm font-semibold">Global Content Ops</div>
              <div className="text-xs text-zinc-500 max-sm:hidden">移民法规内容中台</div>
            </div>
          </Link>
          <nav className="mt-6 space-y-1 text-sm max-lg:mt-3 max-lg:flex max-lg:gap-2 max-lg:overflow-x-auto max-lg:space-y-0 max-lg:pb-1">
            {navItems.map(({ key, label, href, icon: Icon }) => (
              <Link
                key={key}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition max-lg:shrink-0 max-lg:py-2 ${
                  activePage === key ? "bg-white text-zinc-950 shadow-sm" : "text-zinc-500 hover:bg-white hover:text-zinc-950"
                }`}
              >
                <Icon size={17} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <div className="mt-6 rounded-lg border border-zinc-200 bg-white p-4 max-lg:hidden">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck size={16} className="text-teal-600" />
              运营闭环
            </div>
            <p className="mt-3 text-xs leading-6 text-zinc-500">
              法规更新进入证据库，生成内容前先检索来源，发布后用互动和线索数据优化下一轮选题与 Prompt。
            </p>
          </div>
        </aside>

        <section className="flex h-full min-h-0 flex-col overflow-hidden px-8 py-5 max-md:px-4 max-md:py-3">
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4 max-md:gap-3 max-md:pb-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-normal max-md:text-xl">{currentPage.title}</h1>
              <p className="mt-1 max-w-4xl truncate text-sm text-zinc-500 max-md:text-xs">{currentPage.subtitle}</p>
            </div>
            <div className="flex items-center gap-3 max-sm:w-full">
              <input
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                className="h-10 w-72 min-w-0 rounded-lg border border-zinc-200 px-3 text-sm outline-none transition focus:border-teal-600 max-sm:flex-1"
                aria-label="流水线主题"
              />
              <button
                onClick={handleRunPipeline}
                disabled={isRunning}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-zinc-950 px-4 text-sm font-medium text-white transition hover:bg-teal-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw size={16} className={isRunning ? "animate-spin" : ""} />
                <span className="max-sm:hidden">运行闭环</span>
              </button>
            </div>
          </header>

          <div className="mt-4 grid shrink-0 grid-cols-4 gap-3 max-xl:grid-cols-2 max-sm:grid-cols-4">
            <Metric label="法规源" value={sources.length.toString()} helper="公开源 + 样例库" />
            <Metric label="证据片段" value={evidenceSnippets.length.toString()} helper="RAG 可引用" />
            <Metric label="合规通过率" value={`${complianceRate}%`} helper="审核台实时风险" />
            <Metric label="待跟进线索" value={leads.length.toString()} helper="CRM 下一步动作" />
          </div>

          {activePage === "regulations" && (
            <Panel title="法规雷达" icon={<Globe2 size={18} />} action={lastRun} className="mt-4 min-h-0 flex-1">
              <RegulationTable sources={sources} />
            </Panel>
          )}

          {activePage === "evidence" && (
            <Panel title="RAG证据库" icon={<SearchCheck size={18} />} action="来源可追溯" className="mt-4 min-h-0 flex-1">
              <div className="grid grid-cols-3 gap-3 max-lg:grid-cols-1">
                {evidenceSnippets.map((item) => (
                  <div key={item.source} className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                    <div className="text-xs text-zinc-500">{item.source}</div>
                    <div className="mt-2 text-sm font-semibold">{item.topic}</div>
                    <p className="mt-3 text-sm leading-6 text-zinc-800">{item.quote}</p>
                    <div className="mt-4 rounded-md bg-white p-3 text-xs leading-5 text-zinc-500">{item.use}</div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {activePage === "pipeline" && (
            <Panel title="Agent流水线" icon={<Activity size={18} />} action="8步可观察" className="mt-4 min-h-0 flex-1">
              <div className="grid grid-cols-2 gap-3 max-lg:grid-cols-1">
                {steps.map((step, index) => (
                  <div key={step.key} className="flex gap-3 rounded-lg border border-zinc-200 bg-white p-3">
                    <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal-600 text-xs font-semibold text-white">
                      {index + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        {step.name}
                        <CheckCircle2 size={15} className="text-teal-600" />
                      </div>
                      <p className="mt-1 text-xs leading-5 text-zinc-500">{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {activePage === "topic-factory" && (
            <Panel title="选题工厂" icon={<Layers3 size={18} />} action="法规转 Brief" className="mt-4 min-h-0 flex-1">
              <div className="space-y-3">
                {topicBriefs.map((brief) => (
                  <div key={brief.title} className="rounded-lg border border-zinc-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-zinc-500">{brief.source} / {brief.audience}</div>
                        <div className="mt-1 font-semibold">{brief.title}</div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {brief.channels.map((channel) => (
                          <span key={channel} className="rounded-md bg-zinc-50 px-2 py-1 text-xs text-zinc-500">{channel}</span>
                        ))}
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-zinc-600">内容角度：{brief.angle}</p>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {activePage === "content-factory" && (
            <Panel title="内容生成" icon={<FileText size={18} />} action="结构化 JSON 输出" className="mt-4 min-h-0 flex-1">
              <div className="flex flex-wrap gap-2">
                {channels.map((channel) => (
                  <button
                    key={channel}
                    onClick={() => void handleGenerate(channel)}
                    className={`rounded-lg border px-3 py-2 text-sm transition ${
                      activeChannel === channel ? "border-teal-600 bg-teal-600 text-white" : "border-zinc-200 bg-white text-zinc-500 hover:text-zinc-950"
                    }`}
                  >
                    {channelLabel[channel]}
                  </button>
                ))}
              </div>
              {activeDraft && (
                <article className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                  <div className="text-xs text-zinc-500">{channelLabel[activeDraft.channel]} / {activeDraft.audience}</div>
                  <h2 className="mt-2 text-lg font-semibold">{activeDraft.title}</h2>
                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-zinc-950">{activeDraft.body}</p>
                  <div className="mt-4 grid grid-cols-2 gap-3 max-md:grid-cols-1">
                    <div className="rounded-lg bg-white p-3 text-xs leading-5 text-zinc-500">
                      <div className="font-medium text-zinc-950">风险提示</div>
                      {activeDraft.risk_notes.join(" / ")}
                    </div>
                    <div className="rounded-lg bg-white p-3 text-xs leading-5 text-zinc-500">
                      <div className="font-medium text-zinc-950">引用来源</div>
                      {activeDraft.sources.join(" / ")}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-xs text-teal-600">
                    <ArrowUpRight size={14} />
                    {activeDraft.platform_advice}
                  </div>
                </article>
              )}
            </Panel>
          )}

          {activePage === "compliance" && (
            <Panel title="合规审核" icon={<ShieldCheck size={18} />} action="敏感表达扫描" className="mt-4 min-h-0 flex-1">
              <div className="space-y-3">
                {complianceItems.map((item) => (
                  <div key={item.title} className="rounded-lg border border-zinc-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="font-semibold">{item.title}</div>
                      <span className={`rounded-md px-2 py-1 text-xs ${item.status === "通过" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                        {item.status}
                      </span>
                    </div>
                    <div className="mt-3 flex gap-2 text-sm text-zinc-600">
                      <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
                      <span>{item.risk}</span>
                    </div>
                    <div className="mt-3 rounded-md bg-zinc-50 p-3 text-sm leading-6 text-zinc-700">修改建议：{item.fix}</div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {activePage === "calendar" && (
            <Panel title="发布排期" icon={<CalendarDays size={18} />} action="本周内容计划" className="mt-4 min-h-0 flex-1">
              <div className="overflow-hidden rounded-lg border border-zinc-200">
                {calendarItems.map((item) => (
                  <div key={`${item.date}-${item.title}`} className="grid grid-cols-[110px_90px_1fr_100px_88px] gap-3 border-b border-zinc-200 p-4 text-sm last:border-b-0 max-lg:grid-cols-1">
                    <span className="font-medium">{item.date}</span>
                    <span className="text-zinc-500">{item.channel}</span>
                    <span>{item.title}</span>
                    <span className="text-zinc-500">{item.owner}</span>
                    <span className="rounded-md bg-zinc-50 px-2 py-1 text-center text-xs text-zinc-600">{item.status}</span>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {activePage === "leads-crm" && (
            <Panel title="线索CRM" icon={<Users size={18} />} action="互动转跟进任务" className="mt-4 min-h-0 flex-1">
              <div className="grid grid-cols-3 gap-3 max-xl:grid-cols-1">
                {leads.map((lead) => (
                  <div key={lead.name} className="rounded-lg border border-zinc-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold">{lead.name}</div>
                        <div className="mt-1 text-xs text-zinc-500">{lead.segment}</div>
                      </div>
                      <span className="rounded-md bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-700">{lead.score}</span>
                    </div>
                    <p className="mt-4 text-sm leading-6 text-zinc-600">{lead.signal}</p>
                    <div className="mt-4 rounded-md bg-zinc-50 p-3 text-xs leading-5 text-zinc-700">{lead.next}</div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {activePage === "analytics" && (
            <Panel title="数据复盘" icon={<Database size={18} />} action="反向优化内容策略" className="mt-4 min-h-0 flex-1">
              <div className="grid grid-cols-[0.8fr_1.2fr] gap-5 max-lg:grid-cols-1">
                <div className="space-y-3">
                  {Object.entries(analytics.channels).map(([channel, value]) => (
                    <div key={channel}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{channelLabel[channel as Channel]}</span>
                        <span className="text-zinc-500">{value} 条</span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-50">
                        <div className="h-2 rounded-full bg-teal-600" style={{ width: `${Math.max(20, value * 34)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
                  {analytics.prompt_suggestions.map((suggestion) => (
                    <div key={suggestion} className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm leading-6">
                      {suggestion}
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          )}

          {activePage === "prompt-lab" && (
            <Panel title="Prompt实验室" icon={<MessageSquareText size={18} />} action="版本对比" className="mt-4 min-h-0 flex-1">
              <div className="grid grid-cols-3 gap-3 max-xl:grid-cols-1">
                {promptExperiments.map((item) => (
                  <div key={item.name} className="rounded-lg border border-zinc-200 p-4">
                    <div className="font-semibold">{item.name}</div>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                      <MiniMetric label="阅读" value={item.views} />
                      <MiniMetric label="收藏" value={item.saves} />
                      <MiniMetric label="线索" value={item.leads} />
                    </div>
                    <p className="mt-4 text-sm leading-6 text-zinc-600">{item.note}</p>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </section>
      </div>
    </main>
  );
}

function RegulationTable({ sources }: { sources: RegulationSource[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200">
      <table className="w-full min-w-[680px] border-collapse text-left text-sm">
        <thead className="bg-zinc-50 text-xs text-zinc-500">
          <tr>
            <th className="px-4 py-3 font-medium">国家/地区</th>
            <th className="px-4 py-3 font-medium">更新</th>
            <th className="px-4 py-3 font-medium">风险</th>
            <th className="px-4 py-3 font-medium">日期</th>
          </tr>
        </thead>
        <tbody>
          {sources.map((source) => (
            <tr key={source.id} className="border-t border-zinc-200 align-top">
              <td className="px-4 py-4 font-medium">{source.country}</td>
              <td className="px-4 py-4">
                <div className="font-medium">{source.title}</div>
                <div className="mt-1 max-w-2xl text-xs leading-5 text-zinc-500">{source.summary}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {source.tags.map((tag) => (
                    <span key={tag} className="rounded-md bg-zinc-50 px-2 py-1 text-[11px] text-zinc-500">
                      {tag}
                    </span>
                  ))}
                </div>
              </td>
              <td className="px-4 py-4">
                <span className={`rounded-md border px-2 py-1 text-xs ${riskClass[source.risk_level]}`}>
                  {source.risk_level}
                </span>
              </td>
              <td className="px-4 py-4 text-zinc-500">{source.published_at}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Panel({
  title,
  icon,
  action,
  className = "",
  children,
}: {
  title: string;
  icon: React.ReactNode;
  action: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white p-5 shadow-[0_18px_60px_rgba(22,33,31,0.08)] max-md:p-4 ${className}`}>
      <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-base font-semibold">
          <span className="text-teal-600">{icon}</span>
          {title}
        </div>
        <span className="text-xs text-zinc-500">{action}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto pr-1">
        {children}
      </div>
    </section>
  );
}

function Metric({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-zinc-200 bg-white p-3 shadow-[0_18px_60px_rgba(22,33,31,0.08)] max-sm:p-2">
      <div className="truncate text-xs text-zinc-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold max-sm:text-lg">{value}</div>
      <div className="mt-1 truncate text-xs text-zinc-500 max-sm:hidden">{helper}</div>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md bg-zinc-50 p-2">
      <div className="text-zinc-500">{label}</div>
      <div className="mt-1 font-semibold text-zinc-950">{value.toLocaleString()}</div>
    </div>
  );
}

const channels: Channel[] = ["xiaohongshu", "wechat", "crm"];
