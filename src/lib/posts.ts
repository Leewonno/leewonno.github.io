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

// 글 목록에 보여줄 본문 미리보기: 마크다운 문법을 걷어낸 텍스트를 앞에서부터 잘라 씀
const EXCERPT_LENGTH = 100;

function createExcerpt(content: string): string {
  const text = content
    .replace(CODE_BLOCK_PATTERN, "")
    .replace(/<[^>]+>/g, "") // HTML 태그
    .replace(/^\s*\|.*$/gm, "") // 표
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "") // 이미지
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // 링크는 텍스트만 남김
    .replace(/^\s{0,3}(#{1,6}|>+|[-*+]|\d+\.)\s+/gm, "") // 제목, 인용, 목록 기호
    .replace(/^\s*>\s*$/gm, "") // 빈 인용 줄
    .replace(/^\s*([-*_])(\s*\1){2,}\s*$/gm, "") // 구분선
    .replace(/(\*\*|__|\*|~~|`)(.+?)\1/g, "$2") // 강조, 인라인 코드
    .replace(/\s+/g, " ")
    .trim();

  // 이모지 같은 서로게이트 쌍이 반으로 잘리지 않도록 코드 포인트 단위로 셈
  const chars = Array.from(text);
  if (chars.length <= EXCERPT_LENGTH) return text;
  return `${chars.slice(0, EXCERPT_LENGTH).join("").trimEnd()}...`;
}

export type PostMeta = Omit<z.infer<typeof frontmatterSchema>, "draft"> & {
  slug: string;
  cover?: string;
  excerpt: string;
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
    excerpt: createExcerpt(content),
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
