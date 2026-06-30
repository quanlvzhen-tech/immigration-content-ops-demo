export type Channel = "xiaohongshu" | "wechat" | "crm";
export type StepStatus = "pending" | "running" | "completed" | "failed";

export type RegulationSource = {
  id: string;
  country: string;
  source_name: string;
  title: string;
  summary: string;
  url: string;
  published_at: string;
  risk_level: "low" | "medium" | "high";
  tags: string[];
};

export type PipelineStep = {
  key: string;
  name: string;
  status: StepStatus;
  detail: string;
};

export type ContentDraft = {
  channel: Channel;
  title: string;
  body: string;
  audience: string;
  risk_notes: string[];
  sources: string[];
  platform_advice: string;
};

export type PublishRecord = {
  id: string;
  channel: Channel;
  title: string;
  status: "queued" | "published";
  published_at: string;
  metrics: {
    views: number;
    interactions: number;
    followers: number;
    leads: number;
  };
};

export type PipelineResult = {
  status: "completed" | "failed";
  steps: PipelineStep[];
  drafts: ContentDraft[];
  publish_records: PublishRecord[];
};

export type Analytics = {
  totals: {
    published: number;
    views: number;
    interactions: number;
    leads: number;
  };
  channels: Record<Channel, number>;
  prompt_suggestions: string[];
};

export type DashboardState = {
  pipelineStatus: PipelineResult["status"];
  steps: PipelineStep[];
  drafts: ContentDraft[];
  activeDraft: ContentDraft | null;
  publishQueue: PublishRecord[];
};
