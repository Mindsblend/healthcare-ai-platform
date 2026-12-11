import Image from 'next/image'
import Link from 'next/link'
import { BlogPreview } from '@/features/shop/shop.types'

interface Props {
  blog: BlogPreview
}

const Blog = ({ blog }: Props) => {
  return (
    <Link
      href={'/blogs/' + blog.slug}
      className="bg-page flex max-h-min w-full flex-col rounded-[14px] border border-black/25 p-2 sm:rounded-[16.5px] sm:p-2.5"
    >
      {/* top image */}
      <div className="relative aspect-square w-full overflow-hidden rounded-[14px] sm:rounded-[16.5px]">
        <Image
          src={blog.image || '/images/default-blog.png'}
          alt={blog.title}
          fill
          sizes="(max-width: 640px) 221px, (max-width: 1280px) 50vw, 25vw"
          className="object-cover"
        />
        <div className="bg-page absolute top-2.5 right-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full sm:top-3 sm:right-3 sm:h-9.5 sm:w-9.5">
          <Image
            src="/images/binoculars.svg"
            alt="Product icon"
            width={23}
            height={23}
            className="h-[18px] w-[18px] sm:h-[23px] sm:w-[23px]"
          />
        </div>
      </div>

      {/* content */}
      <div className="mt-1.5 flex grow flex-col justify-between rounded-[14px] bg-[#F2F2F2] p-2 sm:mt-2 sm:rounded-[16.5px] sm:p-2.5">
        <div className="text-color-title-on-light">
          <h2 className="font-ray text-sm font-extrabold sm:text-lg">
            {blog.title}
          </h2>
          <div className="font-ray mt-1 line-clamp-2 text-[11px] leading-5 font-medium sm:mt-1.5 sm:text-xs sm:leading-normal">
            <div dangerouslySetInnerHTML={{ __html: blog.description }}></div>
          </div>
        </div>

        {/* footer */}
        <div className="mt-2 flex flex-col gap-2 sm:mt-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2 xl:flex-nowrap">
          <button className="text-color-title-on-dark font-ray flex h-9 w-full cursor-pointer items-center justify-center rounded-3xl bg-black text-[11px] whitespace-nowrap transition hover:bg-gray-800 sm:h-10 sm:max-w-30 sm:flex-1 sm:text-xs">
            مطالعه بیشتر
          </button>
          <div className="hidden items-center gap-1.25 sm:flex">
            <Image
              src={blog.authorImage || '/images/default-avatar.png'}
              alt="writer image"
              width={35}
              height={35}
              className="h-7 w-7 rounded-full bg-cover sm:h-8.75 sm:w-8.75"
            />
            <div>
              <h3 className="font-aria text-color-title-on-light text-xs font-extrabold sm:text-sm">
                {blog.author}
              </h3>
              <p className="font-ray text-color-title-on-light text-[10px] sm:text-xs">
                {blog.authorTitle}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}

export default Blog
