import Link from 'next/link'

export default function ProductNotFound() {
  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="font-aria text-color-title-on-light text-6xl font-extrabold">
        ۴۰۴
      </p>

      <h1 className="font-aria text-color-title-on-light mt-4 text-2xl font-extrabold sm:text-3xl">
        محصول پیدا نشد
      </h1>

      <p className="font-ray text-color-body-on-light mt-3 max-w-md text-sm leading-6 sm:text-base">
        این محصول وجود ندارد، حذف شده است یا آدرس آن تغییر کرده است. می‌توانید
        محصولات دیگر را از فروشگاه مشاهده کنید.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/products"
          className="font-ray text-color-title-on-dark rounded-full bg-black px-6 py-3 text-sm font-bold transition-colors hover:bg-gray-800"
        >
          مشاهده محصولات
        </Link>

        <Link
          href="/"
          className="font-ray text-color-title-on-light rounded-full border border-gray-300 px-6 py-3 text-sm font-bold transition-colors hover:border-gray-500"
        >
          بازگشت به خانه
        </Link>
      </div>
    </div>
  )
}
