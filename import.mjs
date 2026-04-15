import { Client } from "@notionhq/client";
import { markdownToBlocks } from "@tryfabric/martian";
import matter from "gray-matter";
import { globSync } from "glob";
import fs from "fs";
import path from "path";

// ========= 配置区 =========
// 运行方式：node --env-file=.env import.mjs
const NOTION_TOKEN = process.env.NOTION_TOKEN;
const DATABASE_ID = process.env.DATABASE_ID;
const ARTICLES_DIR = "./articles";
// ==========================

if (!NOTION_TOKEN || !DATABASE_ID) {
  console.error("❌ 缺少环境变量 NOTION_TOKEN 或 DATABASE_ID");
  console.error("   请复制 .env.example 为 .env 并填写你的配置");
  process.exit(1);
}

const notion = new Client({ auth: NOTION_TOKEN });
const files = globSync(`${ARTICLES_DIR}/**/*.md`);
console.log(`找到 ${files.length} 个 Markdown 文件\n`);

function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

/**
 * 根据 front matter 构建 Notion 页面属性
 *
 * 支持的 front matter 字段：
 * ---
 * title: 文章标题
 * date: 2024-01-15
 * wechat_link: https://mp.weixin.qq.com/s/xxx
 * gpt_link: https://chat.openai.com/c/xxx
 * ---
 */
function buildProperties(frontMatter, fileName) {
  // 标题：优先 front matter → 文件名
  const title = frontMatter.title || path.basename(fileName, ".md");

  const properties = {
    // ✍️ 标题列（type: title）
    "文章": {
      title: [{ text: { content: title } }],
    },
  };

  // 📅 日期（type: date）
  if (frontMatter.date) {
    const dateStr = new Date(frontMatter.date).toISOString().split("T")[0];
    properties["日期"] = {
      date: { start: dateStr },
    };
  }

  // 🔗 公众号 link（type: url）
  if (frontMatter.wechat_link) {
    properties["公众号 link"] = {
      url: frontMatter.wechat_link,
    };
  }

  // 🔗 chat with gpt（type: url）
  if (frontMatter.gpt_link) {
    properties["chat with gpt"] = {
      url: frontMatter.gpt_link,
    };
  }

  // ⚠️ Relation 属性（主题、insight、principles、weeks、直播）
  // 需要已知关联页面的 page_id 才能设置，
  // 批量导入时一般先跳过，导入后在 Notion 界面手动关联。
  // 如果你有映射表，可以按如下格式添加：
  //
  // if (frontMatter.topics) {
  //   properties["🔑 主题 ｜topics"] = {
  //     relation: frontMatter.topics.map(id => ({ id })),
  //   };
  // }

  return properties;
}

// 逐个文件导入
for (let i = 0; i < files.length; i++) {
  const filePath = files[i];
  const raw = fs.readFileSync(filePath, "utf-8");
  const { data: frontMatter, content } = matter(raw);

  const title = frontMatter.title || path.basename(filePath, ".md");
  const properties = buildProperties(frontMatter, filePath);

  // Markdown → Notion Blocks
  const blocks = markdownToBlocks(content);

  try {
    const firstBatch = blocks.slice(0, 100);
    const page = await notion.pages.create({
      parent: { database_id: DATABASE_ID },
      properties,
      children: firstBatch,
    });

    // 追加剩余 blocks
    if (blocks.length > 100) {
      const remaining = chunkArray(blocks.slice(100), 100);
      for (const chunk of remaining) {
        await notion.blocks.children.append({
          block_id: page.id,
          children: chunk,
        });
      }
    }

    console.log(`✅ [${i + 1}/${files.length}] ${title}`);
  } catch (err) {
    console.error(`❌ [${i + 1}/${files.length}] ${title} — ${err.message}`);
  }

  // 速率限制保护
  await new Promise((r) => setTimeout(r, 350));
}

console.log("\n🎉 全部导入完成！");