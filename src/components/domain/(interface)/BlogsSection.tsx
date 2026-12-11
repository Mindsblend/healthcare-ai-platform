'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef } from 'react'
import type { Swiper as SwiperType } from 'swiper'

import BlogSwiper from '@/components/layout/BlogSwiper'

const BlogsSection = () => {
  const swiperRef = useRef<SwiperType | null>(null)

  return (
    <section
      id="blogs"
      className="container mt-12.5 flex w-full flex-col scroll-mt-24 sm:mt-20"
    >
      {/* Mobile Header */}
      <div className="flex h-8 w-full items-center justify-between gap-5 pl-4 sm:hidden">
        <h2 className="font-aria h-[31px] text-right text-[24px] leading-[31px] font-bold text-black">
          مقالات
        </h2>

        <Link href="/blogs" className="flex h-8 shrink-0 items-center gap-3">
          <span className="font-ray flex items-center text-[16px] leading-[26px] font-bold whitespace-nowrap text-black">
            مشاهده همه
          </span>
          <svg
            width="14"
            height="9"
            viewBox="0 0 14 9"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
            aria-hidden="true"
          >
            <path
              d="M4.5 0.75L0.75 4.5M0.75 4.5L4.5 8.25M0.75 4.5H13.25"
              stroke="#000000"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </div>

      {/* Desktop Header */}
      <div className="text-color-title-on-light hidden w-full flex-wrap items-center justify-between gap-4 text-right sm:flex">
        <div className="flex max-w-xl flex-col items-start">
          <h2 className="font-aria text-color-title-on-light text-3xl font-extrabold xl:text-[40px]">
            دانش برای سلامتی
          </h2>
          <p className="font-ray font-regular text-color-body-on-light mt-1 text-sm xl:text-base">
            مقالات علمی و راهکارهای عملی برای یک زندگی سالم‌تر و باکیفیت‌تر
          </p>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center gap-x-2.5 self-start">
          <button
            type="button"
            onClick={() => swiperRef.current?.slidePrev()}
            aria-label="مقالات قبلی"
            className="flex h-11.25 w-11.25 cursor-pointer items-center justify-center rounded-full border border-[#D9D9D9] bg-[#F2F2F2] xl:h-12.5 xl:w-12.5"
          >
            <Image
              src="/images/arrow-white.svg"
              alt=""
              width={20}
              height={20}
              className="rotate-180 invert"
            />
          </button>
          <button
            type="button"
            onClick={() => swiperRef.current?.slideNext()}
            aria-label="مقالات بعدی"
            className="flex h-11.25 w-11.25 cursor-pointer items-center justify-center rounded-full bg-black xl:h-12.5 xl:w-12.5"
          >
            <Image src="/images/arrow-white.svg" alt="" width={20} height={20} />
          </button>
        </div>
      </div>

      {/* Slider */}
      <div className="mt-5 flex w-full items-center justify-center sm:mt-3">
        <BlogSwiper swiperRef={swiperRef} />
      </div>
    </section>
  )
}

export default BlogsSection
