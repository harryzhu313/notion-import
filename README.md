# Notion Import

批量将 Markdown 文件导入到 Notion 数据库。

## 功能

- 读取 `articles/` 目录下所有 `.md` 文件
- 解析 YAML front matter，自动填充 Notion 数据库属性
- 将 Markdown 正文转换为 Notion Block 格式
- 自动分批处理（Notion API 单次限制 100 个 block）
- 内置速率限制保护，避免触发 API 限流

## 支持的 Front Matter 字段

```yaml
---
title: 文章标题
date: 2024-01-15
wechat_link: https://mp.weixin.qq.com/s/xxx
gpt_link: https://chat.openai.com/c/xxx
---
```


| 字段            | Notion 属性     | 类型    | 说明        |
| ------------- | ------------- | ----- | --------- |
| `title`       | 文章            | title | 缺省时使用文件名  |
| `date`        | 日期            | date  | 发布日期      |
| `wechat_link` | 公众号 link      | url   | 微信公众号原文链接 |
| `gpt_link`    | chat with gpt | url   | GPT 对话链接  |


## 安装

```bash
npm install
```

## 配置

1. 复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

2. 编辑 `.env`，填入你的 Notion 凭据：

```
NOTION_TOKEN=your_notion_integration_token
DATABASE_ID=your_database_id
```

### 获取 Token 和 Database ID

1. 前往 [Notion Integrations](https://www.notion.so/my-integrations) 创建一个 Integration，获取 Token
2. 在 Notion 中打开目标数据库，从 URL 中复制 Database ID（`notion.so/` 后、`?` 前的 32 位字符串）
3. 在数据库页面点击 `...` → `连接` → 添加你的 Integration

## 使用

将 Markdown 文件放入 `articles/` 目录，然后运行：

```bash
node --env-file=.env import.mjs
```

输出示例：

```
找到 99 个 Markdown 文件

✅ [1/99] 「现场总线」与「工业以太网」
✅ [2/99] IO-Link 入门指南
❌ [3/99] 某篇文章 — error message
...

🎉 全部导入完成！
```

## 依赖


| 包                    | 用途                          |
| -------------------- | --------------------------- |
| `@notionhq/client`   | Notion 官方 API SDK           |
| `@tryfabric/martian` | Markdown → Notion Blocks 转换 |
| `gray-matter`        | 解析 YAML front matter        |
| `glob`               | 批量匹配文件路径                    |


