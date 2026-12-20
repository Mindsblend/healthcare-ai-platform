// @vitest-environment jsdom

import '@testing-library/jest-dom'

import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import AdminReviewsPage from '@/app/dashboard/reviews/page'

type FetchHandler = (
  url: string,
  init?: RequestInit,
) => Response | Promise<Response>

const jsonResponse = (
  body: unknown,
  init: { ok?: boolean; status?: number } = {},
): Response =>
  ({
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: async () => body,
  }) as unknown as Response

const review = (overrides: Record<string, unknown> = {}) => ({
  id: 'review-1',
  productId: 10,
  userId: 'user-1',
  authorName: 'سارا محمدی',
  rating: 4,
  title: 'بزرگ و باکیفیت',
  comment: 'دسترس‌پذیری خوب بود',
  status: 'PENDING',
  isVerifiedPurchase: true,
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
  user: { id: 'user-1', firstName: 'سارا', lastName: 'محمودی' },
  product: { id: 10, title: 'مکمل ویتامین', slug: 'mirmol-vitamin' },
  ...overrides,
})

const paginated = (reviews: unknown[], total = reviews.length) => ({
  reviews,
  pagination: {
    page: 1,
    limit: 10,
    total,
    totalPages: Math.ceil(total / 10),
  },
})

const stubFetch = (handler: FetchHandler) => {
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url
      return handler(url, init)
    },
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const getUrls = (fetchMock: ReturnType<typeof stubFetch>) =>
  fetchMock.mock.calls
    .filter(([, init]) => !init?.method || init.method === 'GET')
    .map(([input]) => String(input))

describe('Admin reviews page', () => {
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('loads reviews without a status filter and shows moderation actions', async () => {
    const fetchMock = stubFetch(() => jsonResponse(paginated([review()])))

    render(<AdminReviewsPage />)

    const product = await screen.findByText('مکمل ویتامین')
    const row = product.closest('tr')
    expect(row).not.toBeNull()

    expect(within(row!).getByText('در انتظار بررسی')).toBeInTheDocument()
    expect(
      within(row!).getByRole('button', { name: 'تایید' }),
    ).toBeInTheDocument()
    expect(within(row!).getByRole('button', { name: 'رد' })).toBeInTheDocument()
    expect(
      within(row!).getByRole('button', { name: 'حذف' }),
    ).toBeInTheDocument()

    const initialUrl = getUrls(fetchMock)[0]
    expect(initialUrl).toContain('/api/admin/reviews?')
    // Regression: no status filter must not be sent as an empty enum value.
    expect(initialUrl).not.toContain('status=')
  })

  it('approves a pending review and updates its status', async () => {
    const user = userEvent.setup()
    const fetchMock = stubFetch((url, init) => {
      if (init?.method === 'PATCH') {
        return jsonResponse({
          success: true,
          review: review({ status: 'APPROVED' }),
        })
      }
      return jsonResponse(paginated([review()]))
    })

    render(<AdminReviewsPage />)
    await screen.findByText('مکمل ویتامین')

    await user.click(
      within(screen.getByText('مکمل ویتامین').closest('tr')!).getByRole(
        'button',
        { name: 'تایید' },
      ),
    )

    await waitFor(() => {
      const row = screen.getByText('مکمل ویتامین').closest('tr')!
      expect(within(row).getByText('تایید شده')).toBeInTheDocument()
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/admin/reviews/review-1'),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ status: 'APPROVED' }),
      }),
    )
  })

  it('rejects a pending review and updates its status', async () => {
    const user = userEvent.setup()
    const fetchMock = stubFetch((url, init) => {
      if (init?.method === 'PATCH') {
        return jsonResponse({
          success: true,
          review: review({ status: 'REJECTED' }),
        })
      }
      return jsonResponse(paginated([review()]))
    })

    render(<AdminReviewsPage />)
    await screen.findByText('مکمل ویتامین')

    await user.click(
      within(screen.getByText('مکمل ویتامین').closest('tr')!).getByRole(
        'button',
        { name: 'رد' },
      ),
    )

    await waitFor(() => {
      const row = screen.getByText('مکمل ویتامین').closest('tr')!
      expect(within(row).getByText('رد شده')).toBeInTheDocument()
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/admin/reviews/review-1'),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ status: 'REJECTED' }),
      }),
    )
  })

  it('deletes a review after confirmation', async () => {
    const user = userEvent.setup()
    const fetchMock = stubFetch((url, init) => {
      if (init?.method === 'DELETE') {
        return jsonResponse({ success: true })
      }
      return jsonResponse(paginated([review()]))
    })

    render(<AdminReviewsPage />)
    await screen.findByText('مکمل ویتامین')

    await user.click(
      within(screen.getByText('مکمل ویتامین').closest('tr')!).getByRole(
        'button',
        { name: 'حذف' },
      ),
    )

    await waitFor(() => {
      expect(screen.queryByText('مکمل ویتامین')).not.toBeInTheDocument()
      expect(screen.getByText('نظری یافت نشد.')).toBeInTheDocument()
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/admin/reviews/review-1'),
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('shows the empty state when there are no reviews', async () => {
    stubFetch(() => jsonResponse(paginated([], 0)))

    render(<AdminReviewsPage />)

    expect(await screen.findByText('نظری یافت نشد.')).toBeInTheDocument()
  })

  it('shows the error and recovers when retry succeeds', async () => {
    const user = userEvent.setup()
    let attempt = 0

    stubFetch((url, init) => {
      if (init?.method) return jsonResponse({ success: true })
      attempt += 1
      if (attempt === 1) {
        return jsonResponse({ error: {} }, { ok: false, status: 500 })
      }
      return jsonResponse(paginated([review()]))
    })

    render(<AdminReviewsPage />)

    expect(
      await screen.findByText(
        'بارگذاری نظرات با خطا مواجه شد. لطفاً دوباره تلاش کنید.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'تلاش دوباره' }))

    expect(await screen.findByText('مکمل ویتامین')).toBeInTheDocument()
  })

  it('sends the selected status filter to the API', async () => {
    const user = userEvent.setup()
    const fetchMock = stubFetch(() => jsonResponse(paginated([review()])))

    render(<AdminReviewsPage />)
    await screen.findByText('مکمل ویتامین')

    await user.selectOptions(screen.getByLabelText('وضعیت'), 'PENDING')

    await waitFor(() => {
      expect(
        getUrls(fetchMock).some((url) => url.includes('status=PENDING')),
      ).toBe(true)
    })
  })

  it('shows an access-denied message when the API forbids the request', async () => {
    stubFetch(() =>
      jsonResponse(
        { error: { code: 'UNAUTHORIZED' } },
        { ok: false, status: 403 },
      ),
    )

    render(<AdminReviewsPage />)

    expect(
      await screen.findByText('شما دسترسی مدیریت این بخش را ندارید.'),
    ).toBeInTheDocument()
  })
})
