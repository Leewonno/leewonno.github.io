import { parse } from "yaml";
import { z } from "zod";

const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

const frontmatterSchema = z.object({
  title: z.string().min(1),
  date: z.coerce.date(),
  description: z.string().optional(),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
});

// 본문에서 처음 나오는 이미지를 글 목록 썸네일로 씀 (코드 블록 안의 이미지 문법은 제외)
const CODE_BLOCK_PATTERN = /^(```|~~~)[\s\S]*?^\1/gm;
const IMAGE_PATTERN = /!\[[^\]]*\]\(\s*([^)\s]+)/;

function findFirstImage(content: string): string | undefined {
  return content.replace(CODE_BLOCK_PATTERN, "").match(IMAGE_PATTERN)?.[1];
}

export type PostMeta = Omit<z.infer<typeof frontmatterSchema>, "draft"> & {
  slug: string;
  cover?: string;
};

export type Post = PostMeta & {
  content: string;
};

// src/content/posts/*.md 파일을 빌드 시점에 문자열로 번들링
const rawPosts = import.meta.glob<string>("../content/posts/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

function toSlug(path: string): string {
  return path.split("/").pop()!.replace(/\.md$/, "");
}

function parsePost(path: string, raw: string): Post | null {
  const match = raw.match(FRONTMATTER_PATTERN);
  const result = frontmatterSchema.safeParse(match ? parse(match[1]) : {});

  if (!result.success) {
    throw new Error(`Invalid frontmatter in ${path}: ${result.error.message}`);
  }

  const { draft, ...meta } = result.data;
  if (draft && import.meta.env.PROD) return null;

  const content = match ? raw.slice(match[0].length) : raw;

  return {
    ...meta,
    slug: toSlug(path),
    cover: findFirstImage(content),
    content,
  };
}

const posts: readonly Post[] = Object.entries(rawPosts)
  .map(([path, raw]) => parsePost(path, raw))
  .filter((post): post is Post => post !== null)
  .sort((a, b) => b.date.getTime() - a.date.getTime());

export function getAllPosts(): readonly PostMeta[] {
  return posts.map(({ content: _content, ...meta }) => meta);
}

export function getPostBySlug(slug: string): Post | undefined {
  return posts.find((post) => post.slug === slug);
}

// 날짜만 적은 값('2026-07-28')은 UTC 자정으로 파싱되므로 UTC 로 표시해야 프리렌더 환경과 방문자 시간대에 상관없이 같은 날짜가 나옴
export function formatDate(date: Date): string {
  return date.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
