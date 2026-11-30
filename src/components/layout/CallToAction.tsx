'use client'

import { useState } from 'react'

interface PhoneLine {
  id: string
  labelDesktop: string
  labelMobile: string
  displayNumber: string
  rawNumber: string
}

const PHONE_LINES: PhoneLine[] = [
  {
    id: 'line-1',
    labelDesktop: 'خط اول',
    labelMobile: 'خط ۱',
    displayNumber: '۰۲۱-۶۶۴۳۱۹۵۵',
    rawNumber: '02166431955',
  },
  {
    id: 'line-2',
    labelDesktop: 'خط دوم',
    labelMobile: 'خط ۲',
    displayNumber: '۰۲۱-۶۶۵۶۶۹۰۶',
    rawNumber: '02166566906',
  },
]

const CallToAction = () => {
  const [copiedId, setCopiedId] = useState<string>('')

  const handleCopy = async (id: string, number: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(number)
      setCopiedId(id)
      setTimeout(() => setCopiedId(''), 2000)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = number
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopiedId(id)
      setTimeout(() => setCopiedId(''), 2000)
    }
  }

  return (
    <section className="container py-12" dir="rtl">
      <div className="flex w-full flex-col items-center justify-between gap-5 rounded-2xl bg-[#161A1D] p-5 lg:flex-row lg:gap-10 lg:rounded-[24px] lg:p-10">
        {/* بخش متنی */}
        <div className="flex w-full flex-col items-start gap-5 text-right lg:max-w-[674px] lg:gap-[30px]">
          <span className="font-ray inline-flex h-7 items-center justify-center rounded-full bg-[#B1C8FF] px-4 text-xs leading-[19px] font-bold text-[#161A1D] lg:h-[34px] lg:px-5 lg:text-sm lg:leading-[22px]">
            مشاوره رایگان تلفنی
          </span>

          <div className="flex flex-col items-start gap-2.5 lg:gap-[14px]">
            <h2 className="font-aria text-[20px] leading-[26px] font-bold text-white lg:text-[36px] lg:leading-[47px] lg:font-extrabold">
              مشاوره تلفنی رایگان و پشتیبانی سریع
            </h2>
            <p className="font-ray max-w-[641px] text-xs leading-[19px] font-medium text-[#A1A3A8] lg:text-lg lg:leading-[29px] lg:text-[#A2A2A2]">
              اگر در انتخاب محصول مناسب تردید دارید یا نیاز به راهنمایی و
              پشتیبانی برای سفارش خود دارید، کافی است با ما تماس بگیرید.
              کارشناسان ما به‌صورت مستقیم و تلفنی به تمام سوالات شما پاسخ
              می‌دهند تا با خیال راحت بهترین تصمیم را بگیرید.
            </p>
          </div>
        </div>

        {/* کارت پشتیبانی تلفنی */}
        <div className="flex w-full flex-col gap-[19px] rounded-[14px] border border-[#30353B] bg-[#262A2E] p-3.5 lg:w-[492px] lg:shrink-0 lg:gap-[14px] lg:p-6">
          <div className="flex flex-col items-start gap-0.5 text-right">
            <h3 className="font-aria text-[18px] leading-[23px] font-bold text-white lg:text-[20px] lg:leading-[26px]">
              پشتیبانی تلفنی
            </h3>
            <p className="font-ray text-xs leading-[19px] font-medium text-[#A1A3A8] lg:text-[#A2A2A2]">
              <span className="lg:hidden">پاسخگویی ۲۴ ساعته در ۷ روز هفته</span>
              <span className="hidden lg:inline">
                تماس مستقیم با خطوط ثابت ما
              </span>
            </p>
          </div>

          <div className="flex w-full flex-col gap-1 lg:gap-[9px]">
            {PHONE_LINES.map((line) => {
              const isCopied = copiedId === line.id

              return (
                <div
                  key={line.id}
                  className="flex h-[60px] w-full items-center justify-between rounded-[10px] border border-[#32373D] bg-[#161A1D] px-4 lg:h-[70px] lg:rounded-[14px] lg:border-[#30353B] lg:px-5"
                >
                  <div className="flex flex-col items-start gap-0.5 text-right lg:gap-1">
                    <span className="font-aria text-[10.5px] leading-4 font-normal text-[#A1A3A8] lg:text-xs lg:leading-[19px] lg:text-[#A2A2A2]">
                      <span className="lg:hidden">{line.labelMobile}</span>
                      <span className="hidden lg:inline">
                        {line.labelDesktop}
                      </span>
                    </span>
                    <span className="font-ray text-basefont-bold text-white lg:text-[20px]">
                      {line.displayNumber}
                    </span>
                  </div>

                  <div className="flex items-center gap-[9px] lg:gap-[11px]">
                    <button
                      type="button"
                      onClick={() => handleCopy(line.id, line.rawNumber)}
                      className="font-aria flex h-[33px] min-w-[48px] cursor-pointer items-center justify-center rounded-full border border-[#32373D] bg-[#262A2E] px-3 text-[11px] leading-[17px] font-bold text-[#A1A3A8] transition hover:border-[#B1C8FF]/50 hover:text-white lg:h-[37px] lg:min-w-[66px] lg:border-[#30353B] lg:px-4 lg:text-xs lg:leading-[19px] lg:text-white"
                    >
                      {isCopied ? 'کپی شد' : 'کپی'}
                    </button>

                    <a
                      href={`tel:${line.rawNumber}`}
                      aria-label={`تماس با ${line.displayNumber}`}
                      className="flex h-[34px] w-[36px] items-center justify-center rounded-full bg-[#B1C8FF] text-[#161A1D] transition hover:bg-[#9bb9ff] lg:h-[38px] lg:w-[38px]"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3.5 w-3.5 lg:h-4 lg:w-4"
                      >
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                      </svg>
                    </a>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

export default CallToAction
