import { describe, expect, it } from 'vitest'

import {
  getVisibleProductFaqs,
  MAX_VISIBLE_PRODUCT_FAQS,
  normalizeProductTitle,
  resolveProductPricing,
} from '@/features/shop/productDisplay'

describe('resolveProductPricing', () => {
  it('uses the total price when there is no discount', () => {
    expect(
      resolveProductPricing({ price: 250_000, discount: 0 }),
    ).toMatchObject({
      hasDiscount: false,
      finalPrice: 250_000,
    })
  })

  it('uses the discounted price when it is valid and lower', () => {
    expect(
      resolveProductPricing({
        price: 250_000,
        discount: 20,
        discountedPrice: 200_000,
      }),
    ).toMatchObject({
      hasDiscount: true,
      finalPrice: 200_000,
    })
  })

  it.each([
    { label: 'zero', discount: 0, discountedPrice: 0 },
    { label: 'missing', discount: 20, discountedPrice: null },
    { label: 'not lower', discount: 20, discountedPrice: 250_000 },
    { label: 'negative', discount: 20, discountedPrice: -1 },
  ])(
    'ignores an invalid discounted price ($label)',
    ({ discount, discountedPrice }) => {
      expect(
        resolveProductPricing({ price: 250_000, discount, discountedPrice }),
      ).toMatchObject({
        hasDiscount: false,
        finalPrice: 250_000,
      })
    },
  )
})

describe('getVisibleProductFaqs', () => {
  it('drops empty FAQs and keeps valid ones in order', () => {
    const faqs = [
      { id: 1, question: ' سوال یک ', answer: ' پاسخ یک ' },
      { id: 2, question: '   ', answer: 'پاسخ بی‌سوال' },
      { id: 3, question: 'سوال بی‌پاسخ', answer: '' },
      { id: 4, question: 'سوال دو', answer: 'پاسخ دو' },
    ]

    expect(getVisibleProductFaqs(faqs)).toEqual([
      { id: 1, question: 'سوال یک', answer: 'پاسخ یک' },
      { id: 4, question: 'سوال دو', answer: 'پاسخ دو' },
    ])
  })

  it('limits the list to the number of FAQs the page renders', () => {
    const faqs = Array.from(
      { length: MAX_VISIBLE_PRODUCT_FAQS + 2 },
      (_, index) => ({
        id: index + 1,
        question: `سوال ${index + 1}`,
        answer: `پاسخ ${index + 1}`,
      }),
    )

    expect(getVisibleProductFaqs(faqs)).toHaveLength(MAX_VISIBLE_PRODUCT_FAQS)
  })

  it('handles missing values', () => {
    expect(getVisibleProductFaqs(null)).toEqual([])
    expect(getVisibleProductFaqs(undefined)).toEqual([])
  })
})

describe('normalizeProductTitle', () => {
  it('collapses whitespace and trims legacy titles', () => {
    expect(normalizeProductTitle('  سرمه  چهار مغز  ')).toBe('سرمه چهار مغز')
  })
})
