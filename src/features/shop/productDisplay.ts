import type { FaqType } from './shop.types'

/**
 * The product page renders at most six FAQs (three in each column).
 * Structured data must describe exactly the content that is visible on the
 * page, so both the UI and the JSON-LD builder use this limit.
 */
export const MAX_VISIBLE_PRODUCT_FAQS = 6

/**
 * Normalizes whitespace in a product title without changing its wording.
 * Some legacy rows contain leading/trailing spaces.
 */
export function normalizeProductTitle(title: string) {
  return title.replace(/\s+/g, ' ').trim()
}

type ProductPricingInput = {
  price: number
  discount?: number | null
  discountedPrice?: number | null
}

export type ProductPricing = {
  price: number
  discount: number
  discountedPrice: number | null
  hasDiscount: boolean
  /** The price the customer actually pays (discounted price when valid). */
  finalPrice: number
}

/**
 * Single source of truth for product pricing.
 *
 * Prices are stored in Toman (the product page renders the `تومان` icon).
 * The discounted price is only used when it is a valid, lower integer price,
 * which keeps the visible price and the structured-data price in sync.
 */
export function resolveProductPricing(
  product: ProductPricingInput,
): ProductPricing {
  const price = Number(product.price)

  const discount = Number(product.discount ?? 0)

  const discountedPrice =
    product.discountedPrice == null ? null : Number(product.discountedPrice)

  const hasDiscount =
    Number.isFinite(price) &&
    price >= 0 &&
    Number.isFinite(discount) &&
    discount > 0 &&
    discountedPrice !== null &&
    Number.isFinite(discountedPrice) &&
    discountedPrice >= 0 &&
    discountedPrice < price

  return {
    price,
    discount,
    discountedPrice,
    hasDiscount,
    finalPrice:
      hasDiscount && discountedPrice !== null ? discountedPrice : price,
  }
}

/**
 * Returns the valid FAQs that the page actually renders, in the same order.
 * Empty/invalid entries are excluded so they never reach the UI or JSON-LD.
 */
export function getVisibleProductFaqs(
  faqs: FaqType[] | null | undefined,
): FaqType[] {
  if (!Array.isArray(faqs)) return []

  return faqs
    .filter(
      (faq): faq is FaqType =>
        Boolean(faq) &&
        typeof faq.question === 'string' &&
        faq.question.trim().length > 0 &&
        typeof faq.answer === 'string' &&
        faq.answer.trim().length > 0,
    )
    .slice(0, MAX_VISIBLE_PRODUCT_FAQS)
    .map((faq) => ({
      ...faq,
      question: faq.question.trim(),
      answer: faq.answer.trim(),
    }))
}
