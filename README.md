# 移民法规内容中台 Demo

一个面向海外身份规划业务的 AI 内容运营中台 demo：用 Next.js 做运营后台，用 FastAPI 做 Agent/RAG/API 服务，跑通“法规更新 → 证据检索 → DeepSeek 生成 → 合规审核 → 发布排期 → CRM 跟进 → 数据复盘”的完整闭环。

## 技术栈

- Web：Next.js 16、TypeScript、Tailwind CSS、lucide-react
- API：FastAPI、Pydantic、httpx、pytest
- AI：DeepSeek OpenAI-compatible Chat Completions，默认模型 `deepseek-v4-flash`
- RAG：内置样例法规库 + 轻量关键词检索，保证无网络时也能稳定演示

## 快速启动

```bash
pnpm install
pip install -r apps/api/requirements.txt
```

启动后端：

```bash
python -m uvicorn app.main:app --app-dir apps/api --reload --port 8000
```

启动前端：

```bash
pnpm dev
```

访问：

- 前端：http://localhost:3000
- API 健康检查：http://localhost:8000/api/health

如果没有启动后端，前端会自动使用离线样例数据，仍然可以演示完整流程。

## DeepSeek 配置

复制后端环境变量示例：

```bash
cp apps/api/.env.example apps/api/.env
```

填写：

```bash
DEEPSEEK_API_KEY=你的 DeepSeek API Key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-flash
```

没有 `DEEPSEEK_API_KEY` 时，后端会降级到 mock LLM，保证现场可跑。

## 演示流程

1. 打开前端，查看“法规雷达”中的新加坡、加拿大、美国法规样例。
2. 进入“RAG证据库”，确认内容生成会引用法规来源。
3. 修改顶部主题，例如 `新加坡 MAS 家办监管更新`，点击“运行闭环”。
4. 在“选题工厂”查看法规如何拆成不同平台的内容 Brief。
5. 在“内容生成”切换小红书、公众号、CRM 三种内容。
6. 进入“合规审核”，查看敏感措辞、引用缺失和修改建议。
7. 进入“发布排期”和“线索CRM”，查看内容如何进入排期与销售跟进。
8. 最后查看“数据复盘”和“Prompt实验室”，用表现数据优化下一轮内容策略。

## API

- `GET /api/sources`：法规源列表
- `POST /api/pipeline/run`：完整 Agent 流水线
- `POST /api/content/generate`：单渠道内容生成
- `POST /api/publish/mock`：模拟发布
- `GET /api/analytics`：发布指标与 Prompt 建议
- `GET /api/ops-config`：业务模块、模型栈和发布 adapter 配置

## 验证

```bash
pnpm --filter web test
python -m pytest apps/api/tests -q
pnpm --filter web build
```
