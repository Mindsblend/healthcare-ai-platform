// @vitest-environment jsdom

import '@testing-library/jest-dom'

import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => (
    <img {...props} alt={String(props.alt ?? '')} />
  ),
}))

vi.mock('next/link', () => ({
  default: ({ children, ...props }: Record<string, unknown>) => (
    <a {...props}>{children}</a>
  ),
}))

import QuickPicks, { type QuickPickSource } from '@/app/tags/[slug]/QuickPicks'

const previewItem = (overrides: Record<string, unknown> = {}) => ({
  id: '1',
  title: 'محصول',
  price: 100000,
  discount: 0,
  discountedPrice: null,
  slug: 'prod-1',
  image: '/img.jpg',
  categoryId: 1,
  category: { name: 'دسته', iconPath: '/icon.svg' },
  solution: 'توضیحات',
  ...overrides,
})

const source: QuickPickSource = {
  id: '1',
  slug: 'salamat',
  title: 'سаламат',
  image: '/img.jpg',
  description: 'توضیحات来源',
}

const basePreview = (items: unknown[]) => ({
  productsPreview: items,
  loading: false,
  error: null,
})

describe('QuickPicks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders null when there are no products', () => {
    const { container } = render(
      <QuickPicks
        tagName="بهداشت"
        products={[]}
        preview={basePreview([])}
      />,
    )

    expect(container.firstChild).toBeNull()
  })

  it('renders top seller badge with the tag name', () => {
    render(
      <QuickPicks
        tagName="بهداشت"
        products={[source]}
        preview={basePreview([previewItem()])}
      />,
    )

    expect(screen.getByText('پرفروش‌ترین برای بهداشت')).toBeInTheDocument()
    expect(screen.getByText('سаламат')).toBeInTheDocument()
  })

  it('renders the cheapest option badge for the second product', () => {
    render(
      <QuickPicks
        tagName="بهداشت"
        products={[source, { ...source, id: '2', slug: 'p2', title: 'ارزان' }]}
        preview={
          basePreview([
            previewItem({ id: '1', price: 100000 }),
            previewItem({ id: '2', price: 50000 }),
          ])
        }
      />,
    )

    expect(screen.getByText('گزینه اقتصادی')).toBeInTheDocument()
    expect(screen.getByText('ارزان')).toBeInTheDocument()
  })

  it('uses discountedPrice when it is lower than the base price', () => {
    render(
      <QuickPicks
        tagName="بهداشت"
        products={[source]}
        preview={basePreview([previewItem({ price: 100000, discountedPrice: 70000 })])}
      />,
    )

    expect(screen.getByText('۷۰٬۰۰۰ تومان')).toBeInTheDocument()
    expect(screen.getByText('٪۳۰')).toBeInTheDocument()
  })

  it('applies discount percent when there is no discountedPrice', () => {
    render(
      <QuickPicks
        tagName="بهداشت"
        products={[source]}
        preview={basePreview([previewItem({ price: 100000, discount: 20 })])}
      />,
    )

    expect(screen.getByText('۸۰٬۰۰۰ تومان')).toBeInTheDocument()
    expect(screen.getByText('٪۲۰')).toBeInTheDocument()
  })

  it('falls back to source description when preview item has none', () => {
    render(
      <QuickPicks
        tagName="بهداشت"
        products={[source]}
        preview={basePreview([previewItem({ solution: undefined })])}
      />,
    )

    expect(screen.getByText('توضیحات来源')).toBeInTheDocument()
  })

  it('shows "مشاهده قیمت" when pricing is unavailable', () => {
    render(
      <QuickPicks
        tagName="بهداشت"
        products={[source]}
        preview={basePreview([])}
      />,
    )

    expect(screen.getByText('مشاهده قیمت')).toBeInTheDocument()
  })

  it('renders header and pick cards while preview is loading', () => {
    render(
      <QuickPicks
        tagName="بهداشت"
        products={[source, source]}
        preview={basePreview([])}
      />,
    )

    expect(screen.getByText('پرفروش‌ترین برای بهداشت')).toBeInTheDocument()
    expect(
      screen.getByText('۳ انتخاب برتر بر اساس رضایت خریداران'),
    ).toBeInTheDocument()
  })
})
