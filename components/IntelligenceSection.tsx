'use client'

import Link from 'next/link'
import { useState } from 'react'
import { intelligenceContent } from '@/data/mock'

export default function IntelligenceSection() {
  const [audience, setAudience] = useState<'creator' | 'brand'>('creator')
  const content = intelligenceContent[audience]

  return (
    <section className="px-6 py-24">
      <div className="mx-auto w-full rounded-[36px] border border-[#a694cb]/45 bg-[#ddd0fb] px-8 py-12 text-[#252032] shadow-[0_30px_90px_rgba(38,24,72,0.12)] sm:px-12 sm:py-16 lg:px-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
          <div className="max-w-[760px]">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#6f42ff]">
              Competitive Analysis
            </p>
            <h2 className="mt-5 max-w-[720px] text-4xl font-semibold leading-[0.96] tracking-[-0.07em] text-[#1e172d] lg:text-[4.3rem]">
              {content.title}
            </h2>
            <p className="mt-7 max-w-[620px] text-lg leading-8 text-[#3c3350]/86">
              {content.description}
            </p>
            <Link
              href="/signup"
              className="mt-8 rounded-xl bg-[#17131f] px-5 py-3 text-sm font-semibold uppercase tracking-[0.06em] text-white transition-transform hover:-translate-y-0.5"
            >
              Start Now
            </Link>
          </div>

          <div className="flex items-start justify-start lg:justify-end">
            <div className="flex items-start gap-4">
              <div className="pt-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#6f42ff]">
                <div
                  className={`transition-colors ${
                    audience === 'brand' ? 'text-[#6f42ff]' : 'text-[#8b839f]'
                  }`}
                >
                  I&apos;m a brand
                </div>
                <div
                  className={`mt-5 transition-colors ${
                    audience === 'creator' ? 'text-[#6f42ff]' : 'text-[#8b839f]'
                  }`}
                >
                  I&apos;m a creator
                </div>
              </div>

              <div className="rounded-full border border-[#9487b3] bg-white/80 p-1 shadow-[inset_0_0_0_1px_rgba(96,78,152,0.14)]">
                <div className="flex flex-col">
                  <button
                    type="button"
                    aria-label="Show brand intelligence"
                    onClick={() => setAudience('brand')}
                    className={`h-14 w-14 rounded-full transition-all ${
                      audience === 'brand'
                        ? 'bg-[#6f42ff] shadow-[0_10px_24px_rgba(111,66,255,0.3)]'
                        : 'bg-transparent hover:bg-[#f0eaff]'
                    }`}
                  />
                  <button
                    type="button"
                    aria-label="Show creator intelligence"
                    onClick={() => setAudience('creator')}
                    className={`h-14 w-14 rounded-full transition-all ${
                      audience === 'creator'
                        ? 'bg-[#6f42ff] shadow-[0_10px_24px_rgba(111,66,255,0.3)]'
                        : 'bg-transparent hover:bg-[#f0eaff]'
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-14 overflow-hidden rounded-[18px] border border-[#8f84ab] bg-[#e3d8fc]">
          <div className="grid md:grid-cols-2 xl:grid-cols-4">
            {content.cards.map((card, index) => {
              const Icon = card.icon
              const lastCol = (index + 1) % 4 === 0
              const firstRow = index < 4

              return (
                <div
                  key={card.title}
                  className={`min-h-[270px] p-7 transition-colors hover:bg-white/25 ${
                    !lastCol ? 'xl:border-r xl:border-[#8f84ab]' : ''
                  } ${
                    !firstRow ? 'border-t border-[#8f84ab]' : ''
                  } ${
                    index >= 2 && index < 4 ? 'md:border-t-0' : ''
                  } ${
                    index % 2 === 0 ? 'md:border-r md:border-[#8f84ab] xl:border-r xl:border-[#8f84ab]' : ''
                  }`}
                >
                  <div className="mb-6 text-[#6f42ff]">
                    <Icon className="h-7 w-7" strokeWidth={2.2} />
                  </div>
                  <h3 className="max-w-[240px] text-[1.15rem] font-semibold leading-[1.14] tracking-[-0.04em] text-[#261f35] sm:text-[1.35rem]">
                    {card.title}
                  </h3>
                  <p className="mt-5 max-w-[255px] text-[15px] leading-6 text-[#473d59]/86">
                    {card.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
