'use client'

import Image from 'next/image'
import Link from 'next/link'
import Blog from '@/components/layout/Blog'
import LoadingBar from '@/components/layout/LoadingBar'
import { useBlogsPreview } from '@/features/shop/hooks/blogs/useBlogsPreview'
import type { BlogPreview } from '@/features/shop/shop.types'

const formatDate = new Intl.DateTimeFormat('fa-IR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Tehran',
})

function updatedAt(blog: BlogPreview) {
  const time = new Date(blog.updatedAt).getTime()
  return Number.isFinite(time) ? time : -Infinity
}

function getExcerpt(html: string) {
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&zwnj;|&#8204;/gi, '\u200c')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

function FeaturedBlog({ blog }: { blog: BlogPreview }) {
  const date = updatedAt(blog)
  const excerpt = getExcerpt(blog.description ?? '')

  return (
    <article>
      <Link
        href={`/blogs/${blog.slug}`}
        aria-label={`مطالعه مقالهٔ ${blog.title}`}
        className="group grid overflow-hidden rounded-3xl bg-[#B4E4FF]/25 text-[#161A1D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#161A1D] lg:grid-cols-[47%_53%] lg:rounded-[32px]"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-[#F2F2F2] sm:aspect-video lg:order-last lg:aspect-auto lg:min-h-[430px]">
          <Image
            src={blog.image || '/images/default-blog.png'}
            alt=""
            fill
            priority
            unoptimized={/^https?:\/\//i.test(blog.image ?? '')}
            sizes="(min-width: 1280px) 656px, (min-width: 1024px) 53vw, 100vw"
            className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
          />
        </div>

        <div className="relative isolate flex min-w-0 flex-col items-start justify-center overflow-hidden p-6 sm:p-9 xl:p-12">
          <svg
            aria-hidden="true"
            viewBox="0 0 170 200"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
            className="pointer-events-none absolute -bottom-6 -left-3 -z-10 w-32 text-[#B4E4FF] sm:w-44"
          >
            <path d="M1 200Q71 134 94 32M32 166Q79 141 140 140" />
            <path d="M73 105Q63 50 110 6Q111 70 73 105ZM58 134Q19 96 37 44Q68 80 58 134ZM61 127Q80 82 155 68Q113 125 61 127ZM25 172Q72 119 165 136Q93 174 25 172ZM30 162Q3 156 0 96Q42 124 30 162Z" />
          </svg>

          <div className="font-ray flex items-center gap-2 text-sm font-bold text-[#161A1D]">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              className="size-5 text-[#B4E4FF]"
            >
              <path d="M12 2v20M2 12h20M5 5l14 14M5 19 19 5" />
            </svg>
            تازه‌ترین مقاله
          </div>

          <h2 className="font-aria mt-3 text-2xl leading-[1.55] font-extrabold text-balance break-words sm:text-3xl xl:text-4xl">
            {blog.title}
          </h2>

          {excerpt && (
            <p className="font-ray mt-3 line-clamp-3 text-base leading-8 break-words text-[#454B50]">
              {excerpt}
            </p>
          )}

          <div className="font-ray mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {blog.author && (
              <span className="flex items-center gap-2.5 font-bold">
                <Image
                  src={blog.authorImage || '/images/default-avatar.png'}
                  alt=""
                  width={40}
                  height={40}
                  unoptimized={/^https?:\/\//i.test(blog.authorImage ?? '')}
                  className="size-10 rounded-full object-cover ring-2 ring-white"
                />
                <bdi>{blog.author}</bdi>
              </span>
            )}

            {Number.isFinite(date) && (
              <time
                dateTime={new Date(date).toISOString()}
                className="text-[#51585D]"
              >
                <span className="sr-only">آخرین به‌روزرسانی </span>
                {formatDate.format(date)}
              </time>
            )}
          </div>

          <span className="font-ray mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#161A1D] px-7 py-3 text-base font-bold text-white transition-colors group-hover:bg-black sm:w-auto">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
              className="size-5"
            >
              <path d="M12 6C8.5 3.7 5 4 2 5v14c3-1 6.5-1.3 10 1 3.5-2.3 7-2 10-1V5c-3-1-6.5-1.3-10 1Zm0 0v14" />
            </svg>
            مطالعه مقاله
          </span>
        </div>
      </Link>
    </article>
  )
}

export default function BlogsPage() {
  const { blogs, loading, error } = useBlogsPreview()
  const [latestBlog, ...remainingBlogs] = [...(blogs ?? [])].sort(
    (a, b) => updatedAt(b) - updatedAt(a),
  )

  return (
    <LoadingBar
      loading={loading}
      error={error}
      loadingText="در حال بارگذاری مقاله‌ها…"
    >
      <div
        dir="rtl"
        lang="fa"
        className="container mx-auto max-w-7xl px-4 pt-12 pb-20 sm:px-6 sm:pt-16 xl:pt-20"
      >
        <header className="mx-auto mb-8 max-w-4xl text-center sm:mb-12">
          <h1 className="font-aria text-color-title-on-light text-3xl leading-[1.6] font-extrabold text-balance sm:text-4xl xl:text-5xl">
            زندگی با انرژی و{' '}
            <span className="relative inline-block whitespace-nowrap text-[#161A1D]">
              طول عمر بیشتر
              <svg
                aria-hidden="true"
                viewBox="0 0 280 16"
                preserveAspectRatio="none"
                className="absolute inset-x-0 bottom-0 h-[0.3em] w-full fill-[#B4E4FF]"
              >
                <path d="M2 13Q89 -5 278 9Q121 5 2 16ZM45 15Q170 3 260 13Q149 8 45 15Z" />
              </svg>
            </span>
          </h1>
          <p className="font-ray mx-auto mt-4 max-w-2xl text-base leading-8 text-balance text-[#51585D] sm:text-lg sm:leading-9">
            مقاله‌های علمی و راهکارهای ساده برای تغذیه بهتر، آرامش ذهن و ساختن
            عادت‌های سالم در زندگی روزمره
          </p>
        </header>

        {latestBlog ? (
          <>
            <FeaturedBlog blog={latestBlog} />

            {remainingBlogs.length > 0 && (
              <section aria-labelledby="more-blogs" className="mt-12 sm:mt-16">
                <div className="mb-6 flex items-center gap-3 sm:mb-8">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 26 28"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    className="size-6 text-[#B4E4FF]"
                  >
                    <path d="M23 11 21 2M15 15 6 5M11 23 2 20" />
                  </svg>
                  <h2
                    id="more-blogs"
                    className="font-aria text-color-title-on-light text-2xl font-extrabold sm:text-3xl"
                  >
                    مقاله‌های بیشتر
                  </h2>
                  <span className="mr-2 h-px flex-1 bg-black/10" />
                </div>

                <div className="grid grid-cols-1 justify-items-center gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {remainingBlogs.map((blog) => (
                    <Blog key={blog.id} blog={blog} />
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <p
            role="status"
            className="font-ray rounded-3xl bg-[#F2F2F2] px-5 py-16 text-center text-[#454B50]"
          >
            هنوز مقاله‌ای منتشر نشده است.
          </p>
        )}
      </div>
    </LoadingBar>
  )
}
