'use client'

import { useMemo, useState, useEffect, useRef } from 'react'
import type { ChangeEvent, FocusEvent } from 'react'

import { useCart } from '@/features/shop/hooks/cart/useCart'
import { useRouter } from 'next/navigation'
import { useCreateOrder } from '@/features/shop/hooks/orders/createOrders'
import { useUserAddress } from '@/features/shop/hooks/profile/useUserAddress'
import { useCreateUserAddress } from '@/features/shop/hooks/profile/createUserAddress'
import { useUpdateUserProfile } from '@/features/shop/hooks/profile/updateUserProfile'
import { usePayment } from '@/features/shop/hooks/payment/usePayment'

import type { ShippingInfo, Address } from '@/features/shop/shop.types'
import type { City } from '@/components/types/types'

import {
  getFreeShippingStatus,
  provinces,
  getCitiesByProvince,
  validateFirstName,
  validateLastName,
  validateProvince,
  validateCity,
  validateAddress,
  validatePostalCode,
  validateShippingInfo,
  getValidationErrorsObject,
  validateIdentifierField,
  toPersianDigit,
} from '@/lib/helpers'

import LoadingBar from '@/components/layout/LoadingBar'
import InformPopup from '@/components/layout/InformPopup'

// ============================================================
// Constants
// ============================================================

const TAX_RATE = 0.09
const FREE_SHIPPING_THRESHOLD = 4_000_000
const SHIPPING_COST = 300_000

const PAYMENT_METHOD = 'zarinpal' as const

// ============================================================
// Types
// ============================================================

type FieldErrors = Record<string, string>
type TouchedFields = Record<string, boolean>

type ProductPriceInfo = {
  originalPrice: number
  finalPrice: number
  hasDiscount: boolean
  discountAmount: number
  discountPercent: number
}

// ============================================================
// Helpers
// ============================================================

const formatPrice = (value: number) => value.toLocaleString('fa-IR')

const getItemPrices = (item: {
  product: {
    price?: number | null
    discountedPrice?: number | null
  }
}): ProductPriceInfo => {
  const originalPrice = Math.max(0, item.product.price ?? 0)

  const discountedPrice = item.product.discountedPrice

  const hasDiscount =
    typeof discountedPrice === 'number' &&
    Number.isFinite(discountedPrice) &&
    discountedPrice >= 0 &&
    discountedPrice < originalPrice

  const finalPrice = hasDiscount ? discountedPrice : originalPrice

  const discountAmount = originalPrice - finalPrice

  const discountPercent =
    originalPrice > 0 ? Math.round((discountAmount / originalPrice) * 100) : 0

  return {
    originalPrice,
    finalPrice,
    hasDiscount,
    discountAmount,
    discountPercent,
  }
}

// ============================================================
// Initial State
// ============================================================

const INITIAL_SHIPPING_INFO: ShippingInfo = {
  firstName: '',
  lastName: '',
  city: '',
  province: '',
  email: '',
  phone: '',
  address: '',
  postalCode: '',
  notes: '',
}

// ============================================================
// Component
// ============================================================

const CheckoutPage = () => {
  // ----------------------------------------------------------
  // Hooks
  // ----------------------------------------------------------

  const {
    cartItems,
    loading: cartLoading,
    error: cartError,
    waitForCartSync,
    isAuthenticated,
  } = useCart()

  const router = useRouter()

  // ----------------------------------------------------------
  // Auth guard
  // ----------------------------------------------------------

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(`/auth?callbackUrl=${encodeURIComponent('/order')}`)
    }
  }, [isAuthenticated, router])

  const { createOrder, loading: orderLoading } = useCreateOrder()

  const { createUserAddress } = useCreateUserAddress()

  const { userAddress } = useUserAddress()

  const { updateUserProfile } = useUpdateUserProfile()

  const { initiatePayment, loading: paymentLoading } = usePayment()

  // ----------------------------------------------------------
  // State
  // ----------------------------------------------------------

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  )

  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false)

  const [shippingInfo, setShippingInfo] = useState<ShippingInfo>(
    INITIAL_SHIPPING_INFO,
  )

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const [touchedFields, setTouchedFields] = useState<TouchedFields>({})

  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // ----------------------------------------------------------
  // Derived State
  // ----------------------------------------------------------

  const hasSavedAddresses = Boolean(userAddress?.addresses?.length)

  const availableCities: City[] = useMemo(() => {
    if (!shippingInfo.province) return []

    return getCitiesByProvince(shippingInfo.province)
  }, [shippingInfo.province])

  // ----------------------------------------------------------
  // Cart Calculations
  // ----------------------------------------------------------

  const cartSummary = useMemo(() => {
    const itemsCount = cartItems.reduce((sum, item) => sum + item.quantity, 0)

    const originalTotal = cartItems.reduce((sum, item) => {
      const { originalPrice } = getItemPrices(item)

      return sum + originalPrice * item.quantity
    }, 0)

    const subtotal = cartItems.reduce((sum, item) => {
      const { finalPrice } = getItemPrices(item)

      return sum + finalPrice * item.quantity
    }, 0)

    const savings = originalTotal - subtotal

    const savingsPercent =
      originalTotal > 0 ? Math.round((savings / originalTotal) * 100) : 0

    return {
      itemsCount,
      originalTotal,
      subtotal,
      savings,
      savingsPercent,
    }
  }, [cartItems])

  // ----------------------------------------------------------
  // Tax Calculations
  // ----------------------------------------------------------

  const taxAmount = useMemo(
    () => Math.round(cartSummary.subtotal * TAX_RATE),
    [cartSummary.subtotal],
  )

  // ----------------------------------------------------------
  // Shipping Calculations
  // ----------------------------------------------------------

  const isFreeShipping = useMemo(
    () => getFreeShippingStatus(cartSummary.subtotal, FREE_SHIPPING_THRESHOLD),
    [cartSummary.subtotal],
  )

  const deliveryAmount = isFreeShipping ? 0 : SHIPPING_COST

  // ----------------------------------------------------------
  // Final Amount
  // ----------------------------------------------------------

  const totalAmount = cartSummary.subtotal + taxAmount

  const finalAmount = totalAmount + deliveryAmount

  // ----------------------------------------------------------
  // Address Management
  // ----------------------------------------------------------

  useEffect(() => {
    if (
      !userAddress?.addresses?.length ||
      isAddingNewAddress ||
      selectedAddressId
    ) {
      return
    }

    const defaultAddress = userAddress.addresses.find(
      (address: Address) => address.isDefault,
    )

    const addressToSelect = defaultAddress || userAddress.addresses[0]

    if (!addressToSelect) return

    setSelectedAddressId(addressToSelect.id)

    setShippingInfo((prev) => ({
      ...prev,
      firstName: addressToSelect.firstName,
      lastName: addressToSelect.lastName,
      city: addressToSelect.city,
      province: addressToSelect.province,
      email: addressToSelect.email || '',
      phone: addressToSelect.phone,
      address: addressToSelect.address,
      postalCode: addressToSelect.postalCode,
    }))
  }, [userAddress, isAddingNewAddress, selectedAddressId])

  // ----------------------------------------------------------
  // Address Selection
  // ----------------------------------------------------------

  const handleSelectAddress = (address: Address) => {
    setSelectedAddressId(address.id)

    setShippingInfo((prev) => ({
      ...prev,
      firstName: address.firstName,
      lastName: address.lastName,
      city: address.city,
      province: address.province,
      email: address.email || '',
      phone: address.phone,
      address: address.address,
      postalCode: address.postalCode,
    }))

    setFieldErrors({})
    setTouchedFields({})
  }

  const handleAddNewAddress = () => {
    setIsAddingNewAddress(true)
    setSelectedAddressId(null)
    setShippingInfo(INITIAL_SHIPPING_INFO)
    setFieldErrors({})
    setTouchedFields({})
  }

  const handleCancelNewAddress = () => {
    setIsAddingNewAddress(false)
    setFieldErrors({})
    setTouchedFields({})
  }

  // ----------------------------------------------------------
  // Field Changes
  // ----------------------------------------------------------

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target

    setShippingInfo((prev) => ({
      ...prev,
      [name]: value,
    }))

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({
        ...prev,
        [name]: '',
      }))
    }
  }

  const handleProvinceChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { value } = e.target

    setShippingInfo((prev) => ({
      ...prev,
      province: value,
      city: '',
    }))

    setFieldErrors((prev) => ({
      ...prev,
      province: '',
      city: '',
    }))

    setTouchedFields((prev) => ({
      ...prev,
      province: true,
      city: false,
    }))
  }

  const handleCityChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { value } = e.target

    setShippingInfo((prev) => ({
      ...prev,
      city: value,
    }))

    setFieldErrors((prev) => ({
      ...prev,
      city: '',
    }))

    setTouchedFields((prev) => ({
      ...prev,
      city: true,
    }))
  }

  // ----------------------------------------------------------
  // Field Validation
  // ----------------------------------------------------------

  const handleBlur = async (
    e: FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target

    setTouchedFields((prev) => ({
      ...prev,
      [name]: true,
    }))

    let error: string | null = null

    switch (name) {
      case 'firstName':
        error = validateFirstName(value)?.message || null
        break

      case 'lastName':
        error = validateLastName(value)?.message || null
        break

      case 'email':
      case 'phone': {
        const validation = await validateIdentifierField(value)

        error = validation.isValid ? null : validation.error || null

        break
      }

      case 'province':
        error = validateProvince(value, provinces)?.message || null
        break

      case 'city':
        error =
          validateCity(value, shippingInfo.province, getCitiesByProvince)
            ?.message || null
        break

      case 'address':
        error = validateAddress(value)?.message || null
        break

      case 'postalCode':
        error = validatePostalCode(value)?.message || null
        break

      default:
        break
    }

    setFieldErrors((prev) => ({
      ...prev,
      [name]: error || '',
    }))
  }

  // ----------------------------------------------------------
  // Checkout Submission
  // ----------------------------------------------------------
  const [isCheckoutSubmitting, setIsCheckoutSubmitting] = useState(false)

  const checkoutLockRef = useRef(false)

  const isSubmitting = isCheckoutSubmitting || orderLoading || paymentLoading

  const handleSubmit = async () => {
    // Prevent duplicate submissions, including rapid clicks
    if (checkoutLockRef.current || isSubmitting || cartItems.length === 0) {
      return
    }

    checkoutLockRef.current = true
    setIsCheckoutSubmitting(true)
    setErrorMessage(null)

    try {
      // 1. Mark all fields as touched
      const allTouched = Object.keys(shippingInfo).reduce((acc, key) => {
        acc[key] = true
        return acc
      }, {} as TouchedFields)

      setTouchedFields(allTouched)

      // 2. Validate shipping information
      const validation = await validateShippingInfo(
        shippingInfo,
        provinces,
        getCitiesByProvince,
      )

      if (!validation.isValid) {
        const errors = getValidationErrorsObject(validation.errors)

        setFieldErrors(errors)

        const firstErrorField = validation.errors[0]?.field

        if (firstErrorField) {
          document
            .querySelector(`[name="${firstErrorField}"]`)
            ?.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
            })
        }

        return
      }

      // 3. Wait for pending cart mutations
      await waitForCartSync()

      // 4. Update user profile if necessary
      if (!hasSavedAddresses) {
        await updateUserProfile({
          firstName: shippingInfo.firstName,
          lastName: shippingInfo.lastName,
          email: shippingInfo.email,
          phone: shippingInfo.phone,
        })
      }

      // 5. Create address if necessary
      if (!selectedAddressId) {
        await createUserAddress({
          firstName: shippingInfo.firstName,
          lastName: shippingInfo.lastName,
          city: shippingInfo.city,
          province: shippingInfo.province,
          email: shippingInfo.email,
          phone: shippingInfo.phone,
          address: shippingInfo.address,
          postalCode: shippingInfo.postalCode,
        })
      }

      // 6. Create order
      const orderResult = await createOrder({
        shippingInfo,
        paymentMethod: PAYMENT_METHOD,
      })

      if (!orderResult?.id) {
        throw new Error('خطا در ثبت سفارش')
      }

      // 7. Validate server-side order amount
      const orderTotal = Number(orderResult.totalPrice)

      if (!Number.isFinite(orderTotal) || orderTotal <= 0) {
        throw new Error('مبلغ سفارش معتبر نیست')
      }

      // 8. Initiate payment
      const paymentResult = await initiatePayment({
        amount: orderTotal,
        description: `سفارش شماره ${orderResult.id}`,
        orderId: orderResult.id,
        email: shippingInfo.email,
        mobile: shippingInfo.phone,
      })

      if (!paymentResult.success) {
        throw new Error(paymentResult.error || 'خطا در اتصال به درگاه پرداخت')
      }
    } catch (err) {
      console.error('Checkout error:', err)

      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'خطا در ثبت سفارش، لطفا دوباره تلاش کنید.',
      )
    } finally {
      // Release lock after the process finishes
      checkoutLockRef.current = false
      setIsCheckoutSubmitting(false)
    }
  }

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <LoadingBar
      loading={cartLoading || paymentLoading || orderLoading}
      loadingText={'در حال ورود به درگاه پرداخت...'}
      error={cartError}
    >
      <section className="container my-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 xl:grid-cols-3">
          {/* =================================================
              LEFT: Address / Checkout Form
          ================================================== */}

          <div className="col-span-1 xl:col-span-2">
            <div className="rounded-2xl border-2 border-[#F2F2F2] bg-white p-5 sm:p-8">
              {/* Address Selection */}
              <div dir="rtl" className="space-y-7">
                {hasSavedAddresses && !isAddingNewAddress ? (
                  <>
                    <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-700">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          مرحله نهایی خرید
                        </div>
                        <h2 className="font-aria text-xl font-extrabold text-slate-900 sm:text-2xl">
                          آدرس تحویل سفارش
                        </h2>
                        <p className="font-ray mt-2 text-sm leading-6 text-slate-500">
                          آدرسی را که می‌خواهید سفارش به آن ارسال شود انتخاب
                          کنید.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddNewAddress}
                        className="font-aria inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-700 focus:ring-4 focus:ring-slate-900/10 focus:outline-none"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          className="h-5 w-5"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        >
                          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                        </svg>
                        افزودن آدرس جدید
                      </button>
                    </div>

                    <div className="space-y-3">
                      {userAddress?.addresses?.map((address: Address) => {
                        const isSelected = selectedAddressId === address.id

                        return (
                          <button
                            key={address.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleSelectAddress(address)}
                            className={`group w-full cursor-pointer rounded-2xl border p-4 text-right transition-all duration-200 sm:p-5 ${
                              isSelected
                                ? 'border-emerald-500 bg-emerald-50/50 shadow-[0_0_0_3px_rgba(16,185,129,0.08)]'
                                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                            }`}
                          >
                            <div className="flex items-start gap-3 sm:gap-4">
                              <span
                                className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${isSelected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white text-transparent group-hover:border-slate-400'}`}
                              >
                                <svg
                                  aria-hidden="true"
                                  viewBox="0 0 20 20"
                                  fill="none"
                                  className="h-3.5 w-3.5"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                >
                                  <path
                                    d="m4.5 10 3.5 3.5 7.5-7"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </span>

                              <span className="min-w-0 flex-1">
                                <span className="mb-3 flex flex-wrap items-center gap-2">
                                  <span className="font-aria text-sm font-extrabold text-slate-900 sm:text-base">
                                    {address.firstName} {address.lastName}
                                  </span>
                                  {address.isDefault && (
                                    <span className="font-ray rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                                      آدرس پیش‌فرض
                                    </span>
                                  )}
                                  {isSelected && (
                                    <span className="font-ray rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                                      انتخاب شده
                                    </span>
                                  )}
                                </span>

                                <span className="flex items-start gap-2 text-sm leading-7 text-slate-600">
                                  <svg
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    className="mt-1 h-4 w-4 shrink-0 text-slate-400"
                                    stroke="currentColor"
                                    strokeWidth="1.7"
                                  >
                                    <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                                    <circle cx="12" cy="10" r="2.5" />
                                  </svg>
                                  <span>{address.address}</span>
                                </span>

                                <span className="font-ray mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-200/80 pt-3 text-xs font-medium text-slate-500 sm:text-sm">
                                  <span>
                                    استان:{' '}
                                    <b className="font-bold text-slate-700">
                                      {address.province}
                                    </b>
                                  </span>
                                  <span>
                                    شهر:{' '}
                                    <b className="font-bold text-slate-700">
                                      {address.city}
                                    </b>
                                  </span>
                                  <span>
                                    کد پستی:{' '}
                                    <b className="font-bold text-slate-700">
                                      {toPersianDigit(address.postalCode)}
                                    </b>
                                  </span>
                                  <span>
                                    تلفن:{' '}
                                    <b
                                      dir="ltr"
                                      className="font-bold text-slate-700"
                                    >
                                      {toPersianDigit(address.phone)}
                                    </b>
                                  </span>
                                </span>
                              </span>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col gap-3 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-700">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          اطلاعات ارسال
                        </div>
                        <h2 className="font-aria text-xl font-extrabold text-slate-900 sm:text-2xl">
                          {hasSavedAddresses
                            ? 'ثبت آدرس جدید'
                            : 'اطلاعات گیرنده و آدرس'}
                        </h2>
                        <p className="font-ray mt-2 text-sm leading-6 text-slate-500">
                          اطلاعات را دقیق وارد کنید تا سفارش بدون مشکل به دستتان
                          برسد.
                        </p>
                      </div>

                      {hasSavedAddresses && (
                        <button
                          type="button"
                          onClick={handleCancelNewAddress}
                          className="font-ray inline-flex h-10 cursor-pointer items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 sm:self-auto"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            className="h-4 w-4"
                            stroke="currentColor"
                            strokeWidth="1.8"
                          >
                            <path
                              d="m15 18-6-6 6-6M9 12h11"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          بازگشت به آدرس‌ها
                        </button>
                      )}
                    </div>

                    <form
                      className="space-y-7"
                      onSubmit={(e) => {
                        e.preventDefault()
                        handleSubmit()
                      }}
                    >
                      <section className="space-y-4">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold text-slate-700">
                            ۱
                          </span>
                          <h3 className="font-aria text-sm font-extrabold text-slate-800">
                            مشخصات گیرنده
                          </h3>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="checkout-firstName"
                              className="font-ray mb-2 block text-xs font-bold text-slate-600"
                            >
                              نام <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="checkout-firstName"
                              name="firstName"
                              type="text"
                              autoComplete="given-name"
                              placeholder="نام گیرنده"
                              value={shippingInfo.firstName}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              className={`font-aria h-12 w-full rounded-xl border bg-slate-50 px-4 text-sm font-semibold text-slate-800 transition outline-none placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:ring-4 ${touchedFields.firstName && fieldErrors.firstName ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/10'}`}
                            />
                            {touchedFields.firstName &&
                              fieldErrors.firstName && (
                                <p className="font-ray mt-1.5 text-xs text-rose-600">
                                  {fieldErrors.firstName}
                                </p>
                              )}
                          </div>

                          <div>
                            <label
                              htmlFor="checkout-lastName"
                              className="font-ray mb-2 block text-xs font-bold text-slate-600"
                            >
                              نام خانوادگی{' '}
                              <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="checkout-lastName"
                              name="lastName"
                              type="text"
                              autoComplete="family-name"
                              placeholder="نام خانوادگی گیرنده"
                              value={shippingInfo.lastName}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              className={`font-aria h-12 w-full rounded-xl border bg-slate-50 px-4 text-sm font-semibold text-slate-800 transition outline-none placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:ring-4 ${touchedFields.lastName && fieldErrors.lastName ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/10'}`}
                            />
                            {touchedFields.lastName && fieldErrors.lastName && (
                              <p className="font-ray mt-1.5 text-xs text-rose-600">
                                {fieldErrors.lastName}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="checkout-phone"
                              className="font-ray mb-2 block text-xs font-bold text-slate-600"
                            >
                              شماره تماس{' '}
                              <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="checkout-phone"
                              name="phone"
                              type="tel"
                              inputMode="tel"
                              autoComplete="tel"
                              dir="ltr"
                              placeholder="09xxxxxxxxx"
                              value={shippingInfo.phone}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              className={`font-aria h-12 w-full rounded-xl border bg-slate-50 px-4 text-left text-sm font-semibold text-slate-800 transition outline-none placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:ring-4 ${touchedFields.phone && fieldErrors.phone ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/10'}`}
                            />
                            {touchedFields.phone && fieldErrors.phone && (
                              <p className="font-ray mt-1.5 text-xs text-rose-600">
                                {fieldErrors.phone}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="checkout-email"
                              className="font-ray mb-2 block text-xs font-bold text-slate-600"
                            >
                              ایمیل{' '}
                              <span className="text-slate-400">(اختیاری)</span>
                            </label>
                            <input
                              id="checkout-email"
                              name="email"
                              type="email"
                              inputMode="email"
                              autoComplete="email"
                              dir="ltr"
                              placeholder="example@email.com"
                              value={shippingInfo.email}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              className={`font-aria h-12 w-full rounded-xl border bg-slate-50 px-4 text-left text-sm font-semibold text-slate-800 transition outline-none placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:ring-4 ${touchedFields.email && fieldErrors.email ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/10'}`}
                            />
                            {touchedFields.email && fieldErrors.email && (
                              <p className="font-ray mt-1.5 text-xs text-rose-600">
                                {fieldErrors.email}
                              </p>
                            )}
                          </div>
                        </div>
                      </section>

                      <section className="space-y-4">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold text-slate-700">
                            ۲
                          </span>
                          <h3 className="font-aria text-sm font-extrabold text-slate-800">
                            موقعیت و نشانی
                          </h3>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="checkout-province"
                              className="font-ray mb-2 block text-xs font-bold text-slate-600"
                            >
                              استان <span className="text-rose-500">*</span>
                            </label>
                            <select
                              id="checkout-province"
                              name="province"
                              value={shippingInfo.province}
                              onChange={handleProvinceChange}
                              onBlur={handleBlur}
                              className={`font-aria h-12 w-full rounded-xl border bg-slate-50 px-4 text-sm font-semibold text-slate-800 transition outline-none focus:bg-white focus:ring-4 ${touchedFields.province && fieldErrors.province ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/10'}`}
                            >
                              <option value="">استان را انتخاب کنید</option>
                              {provinces.map((province) => (
                                <option key={province.id} value={province.name}>
                                  {province.name}
                                </option>
                              ))}
                            </select>
                            {touchedFields.province && fieldErrors.province && (
                              <p className="font-ray mt-1.5 text-xs text-rose-600">
                                {fieldErrors.province}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="checkout-city"
                              className="font-ray mb-2 block text-xs font-bold text-slate-600"
                            >
                              شهر <span className="text-rose-500">*</span>
                            </label>
                            <select
                              id="checkout-city"
                              name="city"
                              value={shippingInfo.city}
                              onChange={handleCityChange}
                              onBlur={handleBlur}
                              disabled={!shippingInfo.province}
                              className={`font-aria h-12 w-full rounded-xl border bg-slate-50 px-4 text-sm font-semibold text-slate-800 transition outline-none focus:bg-white focus:ring-4 disabled:cursor-not-allowed disabled:opacity-50 ${touchedFields.city && fieldErrors.city ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/10'}`}
                            >
                              <option value="">
                                {shippingInfo.province
                                  ? 'شهر را انتخاب کنید'
                                  : 'ابتدا استان را انتخاب کنید'}
                              </option>
                              {availableCities.map((city) => (
                                <option key={city.id} value={city.name}>
                                  {city.name}
                                </option>
                              ))}
                            </select>
                            {touchedFields.city && fieldErrors.city && (
                              <p className="font-ray mt-1.5 text-xs text-rose-600">
                                {fieldErrors.city}
                              </p>
                            )}
                          </div>

                          <div className="sm:col-span-2">
                            <label
                              htmlFor="checkout-address"
                              className="font-ray mb-2 block text-xs font-bold text-slate-600"
                            >
                              آدرس کامل <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="checkout-address"
                              name="address"
                              type="text"
                              autoComplete="street-address"
                              placeholder="خیابان، کوچه، پلاک، واحد و ..."
                              value={shippingInfo.address}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              className={`font-aria h-12 w-full rounded-xl border bg-slate-50 px-4 text-sm font-semibold text-slate-800 transition outline-none placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:ring-4 ${touchedFields.address && fieldErrors.address ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/10'}`}
                            />
                            {touchedFields.address && fieldErrors.address && (
                              <p className="font-ray mt-1.5 text-xs text-rose-600">
                                {fieldErrors.address}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="checkout-postalCode"
                              className="font-ray mb-2 block text-xs font-bold text-slate-600"
                            >
                              کد پستی <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="checkout-postalCode"
                              name="postalCode"
                              type="text"
                              inputMode="numeric"
                              autoComplete="postal-code"
                              dir="ltr"
                              placeholder="۱۰ رقم کد پستی"
                              value={shippingInfo.postalCode}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              className={`font-aria h-12 w-full rounded-xl border bg-slate-50 px-4 text-left text-sm font-semibold text-slate-800 transition outline-none placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:ring-4 ${touchedFields.postalCode && fieldErrors.postalCode ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/10'}`}
                            />
                            {touchedFields.postalCode &&
                              fieldErrors.postalCode && (
                                <p className="font-ray mt-1.5 text-xs text-rose-600">
                                  {fieldErrors.postalCode}
                                </p>
                              )}
                          </div>
                        </div>
                      </section>
                    </form>
                  </>
                )}

                {/* Order Notes */}
                <div className="border-t border-slate-100 pt-6">
                  <label
                    htmlFor="checkout-notes"
                    className="font-ray mb-2 block text-sm font-bold text-slate-700"
                  >
                    توضیحات سفارش{' '}
                    <span className="font-normal text-slate-400">
                      (اختیاری)
                    </span>
                  </label>
                  <textarea
                    id="checkout-notes"
                    name="notes"
                    placeholder="اگر نکته‌ای درباره زمان یا نحوه تحویل سفارش دارید، اینجا بنویسید..."
                    value={shippingInfo.notes}
                    onChange={handleChange}
                    rows={3}
                    className="font-aria w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 font-medium text-slate-800 transition outline-none placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* =================================================
              RIGHT: Order Summary
          ================================================== */}

          <div className="space-y-6">
            {/* =================================================
                Invoice Summary
            ================================================== */}

            <div className="box-border flex w-full flex-col gap-8 rounded-[25px] border-2 border-[#F2F2F2] px-5 py-7 sm:px-[30px]">
              <h2 className="font-aria text-right text-xl font-bold text-[#09090B]">
                خلاصه فاکتور
              </h2>

              <div className="flex w-full flex-col gap-[14px]">
                {/* Products Price */}

                <div className="flex items-center justify-between gap-3">
                  <span className="font-ray text-sm font-bold text-[#555555] sm:text-base">
                    قیمت کالاها ({formatPrice(cartSummary.itemsCount)})
                  </span>

                  <span className="font-ray text-sm font-bold text-[#09090B] sm:text-base">
                    {formatPrice(cartSummary.subtotal)} تومان
                  </span>
                </div>

                {/* Customer Savings */}

                {cartSummary.savings > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-x-3">
                    <span className="font-ray text-sm font-bold text-[#555555] sm:text-base">
                      سود شما از این خرید
                    </span>

                    <span className="font-ray text-sm font-bold text-[#007926] sm:text-base">
                      ({formatPrice(cartSummary.savingsPercent)}٪){' '}
                      {formatPrice(cartSummary.savings)} تومان
                    </span>
                  </div>
                )}

                {/* Tax */}

                <div className="flex items-center justify-between gap-3">
                  <span className="font-ray text-sm font-bold text-[#555555] sm:text-base">
                    مالیات (۹٪)
                  </span>

                  <span className="font-ray text-sm font-bold text-[#09090B] sm:text-base">
                    {formatPrice(taxAmount)} تومان
                  </span>
                </div>

                {/* Shipping */}

                <div className="flex items-center justify-between gap-3">
                  <span className="font-ray text-sm font-bold text-[#555555] sm:text-base">
                    هزینه ارسال
                  </span>

                  {isFreeShipping ? (
                    <span className="font-ray rounded-[5px] bg-[#F0FDF4] px-4 py-[3px] text-xs font-medium text-[#007926]">
                      رایگان
                    </span>
                  ) : (
                    <span className="font-ray text-sm font-bold text-[#09090B] sm:text-base">
                      {formatPrice(deliveryAmount)} تومان
                    </span>
                  )}
                </div>
              </div>

              {/* Final Amount */}

              <div className="flex w-full items-start justify-between gap-3 border-t border-[#E5E5E5] pt-5">
                <span className="font-aria text-base font-bold text-[#09090B] sm:text-lg">
                  مبلغ قابل پرداخت
                </span>

                <div className="flex flex-col items-start gap-0.5">
                  <span className="font-aria text-xl font-extrabold text-[#09090B] sm:text-2xl">
                    {formatPrice(finalAmount)}
                  </span>

                  <span className="font-ray self-end text-[13px] font-bold text-[#A1A1AA]">
                    تومان
                  </span>
                </div>
              </div>

              {/* Payment Button */}

              <div className="flex w-full flex-col items-center gap-[10px]">
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting || cartItems.length === 0}
                  className="font-aria flex h-[54px] w-full cursor-pointer items-center justify-center gap-3 rounded-[10px] bg-black px-3 py-2.5 text-base font-bold text-white transition-all duration-200 hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-500 disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />

                      <span>
                        {paymentLoading
                          ? 'در حال اتصال به درگاه پرداخت...'
                          : orderLoading
                            ? 'در حال ثبت سفارش...'
                            : 'در حال آماده‌سازی پرداخت...'}
                      </span>
                    </>
                  ) : (
                    'ورود به درگاه و پرداخت نهایی'
                  )}
                </button>

                <span className="font-ray text-center text-xs font-medium text-[#555555]">
                  🔒 پرداخت امن با کلیه کارت‌های عضو شتاب
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Error Popup */}

        <InformPopup message={errorMessage} />
      </section>
    </LoadingBar>
  )
}

export default CheckoutPage
