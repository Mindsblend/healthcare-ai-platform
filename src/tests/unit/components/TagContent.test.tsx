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

vi.mock('next/navigation', () => ({
  useSearchParams: vi.fn(() => new URLSearchParams()),
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
  })),
}))

vi.mock('@/features/shop/hooks/products/useProductsPreview', () => ({
  useProductsPreview: vi.fn(),
}))

vi.mock('@/features/shop/hooks/categories/useCategories', () => ({
  useCategories: vi.fn(() => ({ categories: [], loading: false, error: null })),
}))

import { useProductsPreview } from '@/features/shop/hooks/products/useProductsPreview'
import TagContent from '@/app/tags/[slug]/TagContent'

const mockUseProductsPreview = vi.mocked(useProductsPreview)

const products = [
  {
    id: '1',
    slug: 'prod-1',
    title: 'محصول ۱',
    image: '/img.jpg',
    description: 'توضیحات',
  },
]

describe('TagContent', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockReturnValue({
        matches: false,
        media: '',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(() => true),
      }),
    })

    mockUseProductsPreview.mockReturnValue({
      productsPreview: [],
      loading: false,
      error: null,
    })
  })

  it('renders QuickPicks and TagProducts with the given products', () => {
    render(
      <TagContent tagName="بهداشت" tagSlug="behdasht" products={products} />,
    )

    expect(screen.getByText('پرفروش‌ترین برای بهداشت')).toBeInTheDocument()
    expect(screen.getByText('محصولات مرتبط با بهداشت')).toBeInTheDocument()
    expect(screen.getByText('محصول ۱')).toBeInTheDocument()
  })

  it('passes product ids to TagProducts', () => {
    render(
      <TagContent tagName="بهداشت" tagSlug="behdasht" products={products} />,
    )

    expect(
      screen.getByRole('link', { name: /مشاهده محصول محصول ۱/ }),
    ).toBeInTheDocument()
  })

  it('shows loading bar text while preview is loading', () => {
    mockUseProductsPreview.mockReturnValue({
      productsPreview: [],
      loading: true,
      error: null,
    })

    render(
      <TagContent tagName="بهداشت" tagSlug="behdasht" products={products} />,
    )

    expect(screen.getByText('در حال بارگذاری محصولات مرتبط')).toBeInTheDocument()
  })

  it('shows error message when preview fails', () => {
    mockUseProductsPreview.mockReturnValue({
      productsPreview: [],
      loading: false,
      error: 'Failed to load',
    })

    render(
      <TagContent tagName="بهداشت" tagSlug="behdasht" products={products} />,
    )

    expect(screen.getByText(/خطا در بارگذاری: Failed to load/)).toBeInTheDocument()
  })

  it('calls useProductsPreview once', () => {
    render(
      <TagContent tagName="بهداشت" tagSlug="behdasht" products={products} />,
    )

    expect(mockUseProductsPreview).toHaveBeenCalledTimes(1)
    expect(screen.getByText('پرفروش‌ترین برای بهداشت')).toBeInTheDocument()
  })
})
