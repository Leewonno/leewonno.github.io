import { Link } from 'react-router'
import { formatDate, type PostMeta } from '@/lib/posts'

type PostListProps = {
  posts: readonly PostMeta[]
}

const THUMBNAIL_CLASS =
  'aspect-[1200/630] w-full shrink-0 overflow-hidden rounded-xl bg-code sm:w-60'

export default function PostList({ posts }: PostListProps) {
  if (posts.length === 0) {
    return <p className="text-sm text-muted">아직 작성된 글이 없습니다.</p>
  }

  return (
    <ul>
      {posts.map((post) => (
        <li key={post.slug}>
          <Link
            to={`/blog/${post.slug}/`}
            className="group flex flex-col gap-4 border-b border-border py-5 sm:flex-row sm:items-start sm:gap-6 sm:py-6"
          >
            {post.cover ? (
              <img
                src={post.cover}
                alt=""
                loading="lazy"
                className={`${THUMBNAIL_CLASS} block object-cover`}
              />
            ) : (
              // 이미지가 없는 글은 같은 크기 칸에 제목을 넣어 목록 줄을 맞춤 (제목이 옆에 있으므로 스크린리더에서는 숨김)
              <div
                aria-hidden
                className={`${THUMBNAIL_CLASS} flex items-center justify-center p-6 text-center text-base leading-snug font-semibold text-muted sm:p-4 sm:text-sm`}
              >
                <span className="line-clamp-3">{post.title}</span>
              </div>
            )}
            <div className="min-w-0 sm:flex-1">
              <h3 className="mb-1 text-lg leading-snug font-semibold group-hover:text-accent sm:mb-1.5 sm:text-[19px]">
                {post.title}
              </h3>
              {post.description && (
                <p className="mb-2 line-clamp-2 text-sm text-muted sm:text-[15px]">
                  {post.description}
                </p>
              )}
              <time className="text-sm text-muted" dateTime={post.date.toISOString()}>
                {formatDate(post.date)}
              </time>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
