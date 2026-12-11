'use client'

import type { RefObject } from 'react'
import type { Swiper as SwiperType } from 'swiper'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay } from 'swiper/modules'

import 'swiper/css'

import { useBlogsPreview } from '@/features/shop/hooks/blogs/useBlogsPreview'
import Blog from './Blog'

interface Props {
  swiperRef?: RefObject<SwiperType | null>
}

export default function BlogSwiper({ swiperRef }: Props) {
  const { blogs, loading, error } = useBlogsPreview()

  if (loading) {
    return (
      <div className="h-[330px] w-full animate-pulse rounded-lg bg-gray-200 sm:h-80" />
    )
  }

  if (error) {
    return (
      <div className="font-ray flex h-[330px] w-full items-center justify-center text-sm text-red-600">
        خطا در بارگذاری مقالات: {error}
      </div>
    )
  }

  if (!blogs.length) {
    return (
      <div className="font-ray flex h-[330px] w-full items-center justify-center text-sm text-[#555555]">
        مقاله‌ای یافت نشد
      </div>
    )
  }

  return (
    <div className="w-full">
      <Swiper
        onSwiper={(swiper) => {
          if (swiperRef) swiperRef.current = swiper
        }}
        modules={[Autoplay]}
        spaceBetween={15}
        autoplay={
          blogs.length > 1
            ? {
                delay: 5000,
                disableOnInteraction: false,
              }
            : false
        }
        breakpoints={{
          0: {
            slidesPerView: 'auto',
            spaceBetween: 15,
          },
          640: {
            slidesPerView: 2.4,
            spaceBetween: 20,
          },
          1024: {
            slidesPerView: 3.3,
            spaceBetween: 20,
          },
          1280: {
            slidesPerView: 4.1,
            spaceBetween: 20,
          },
          1440: {
            slidesPerView: 4.3,
            spaceBetween: 20,
          },
        }}
        className="w-full max-sm:px-[2px]! max-sm:py-1.5!"
      >
        {blogs.map((blog) => (
          <SwiperSlide key={blog.id} className="max-sm:w-[221px]!">
            <div className="flex justify-center">
              <Blog blog={blog} />
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  )
}
