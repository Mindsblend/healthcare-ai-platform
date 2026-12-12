'use client'

import { useState } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { FaqType } from '@/features/shop/shop.types'
import { getVisibleProductFaqs } from '@/features/shop/productDisplay'

interface FaqItemProps {
  item: FaqType
  isOpen: boolean
  onToggle: () => void
  answerId: string
}

const FaqItem = ({ item, isOpen, onToggle, answerId }: FaqItemProps) => {
  return (
    <div>
      {/* Question */}
      <h2 className="font-aria text-color-title-on-light text-base font-extrabold sm:text-xl">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls={answerId}
          className="flex w-full cursor-pointer items-start justify-between gap-4 text-right text-inherit"
        >
          <span>{item.question}</span>

          <motion.span
            animate={{ rotate: isOpen ? -90 : 0 }}
            transition={{ duration: 0.3 }}
            aria-hidden="true"
            className="shrink-0"
          >
            <Image
              src="/images/arrow.svg"
              alt=""
              width={10}
              height={10}
              className="h-5 w-5"
              aria-hidden="true"
            />
          </motion.span>
        </button>
      </h2>

      {/*
        The answer stays in the DOM (collapsed with height/opacity) so the
        visible FAQ content is available to crawlers and matches the FAQPage
        structured data, while the accordion interaction is unchanged.
      */}
      <motion.div
        id={answerId}
        initial={false}
        animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.35, ease: 'easeInOut' }}
        className="overflow-hidden"
        aria-hidden={!isOpen}
      >
        <p className="font-ray text-color-body-on-light max-w-full pt-3.5 pb-3 text-xs font-medium sm:max-w-[596px] sm:text-base">
          {item.answer}
        </p>
      </motion.div>
    </div>
  )
}

interface QuestionsProps {
  faqs: FaqType[]
  /** Distinguishes the mobile and desktop instances rendered on the page. */
  idPrefix?: string
}

const Questions = ({ faqs, idPrefix = 'product' }: QuestionsProps) => {
  const [activeId, setActiveId] = useState<number | null>(null)

  const visibleFaqs = getVisibleProductFaqs(faqs)

  const leftFaqs = visibleFaqs.slice(0, 3)
  const rightFaqs = visibleFaqs.slice(3)

  return (
    <div className="flex w-full flex-col justify-between gap-6 sm:mt-11 md:gap-10 lg:flex-row">
      {/* left side */}
      <div className="w-full lg:w-1/2">
        {leftFaqs.map((item, index) => {
          const isOpen = activeId === item.id

          return (
            <div key={item.id}>
              <FaqItem
                item={item}
                isOpen={isOpen}
                onToggle={() => setActiveId(isOpen ? null : item.id)}
                answerId={`${idPrefix}-faq-answer-${item.id}`}
              />
              {index !== leftFaqs.length - 1 && (
                <hr className="border-color-title-on-light my-2.5 border" />
              )}
            </div>
          )
        })}
      </div>

      {/* right side */}
      <div className="w-full lg:w-1/2">
        {rightFaqs.map((item, index) => {
          const isOpen = activeId === item.id

          return (
            <div key={item.id}>
              <FaqItem
                item={item}
                isOpen={isOpen}
                onToggle={() => setActiveId(isOpen ? null : item.id)}
                answerId={`${idPrefix}-faq-answer-${item.id}`}
              />
              {index !== rightFaqs.length - 1 && (
                <hr className="border-color-title-on-light my-2.5 border" />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Questions
