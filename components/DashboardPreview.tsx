'use client'

import { motion } from 'framer-motion'
import { BarChart3, ChevronRight, Circle, Search, SlidersHorizontal } from 'lucide-react'

const brands = [
  {
    name: 'ModeHaus',
    score: '9.1/10',
    category: 'Lifestyle',
    focus: 'Home Styling',
    reach: '$182,430',
    growth: '+18%',
  },
  {
    name: 'Brie Studio',
    score: '8.8/10',
    category: 'Education',
    focus: 'Creator Coaching',
    reach: '$148,920',
    growth: '+12%',
  },
  {
    name: 'Luna Skin',
    score: '8.4/10',
    category: 'Beauty',
    focus: 'Skincare',
    reach: '$126,780',
    growth: '+15%',
  },
  {
    name: 'Northstar Fit',
    score: '8.2/10',
    category: 'Wellness',
    focus: 'Programs',
    reach: '$97,460',
    growth: '+9%',
  },
  {
    name: 'Sunday Goods',
    score: '7.9/10',
    category: 'Retail',
    focus: 'Everyday Essentials',
    reach: '$88,210',
    growth: '+7%',
  },
]

const DASHBOARD_WIDTH = 1540
const DASHBOARD_HEIGHT = 860

export function DashboardPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.2 }}
      style={{
        width: '100%',
      }}
      className="
        relative
        w-full
        overflow-hidden
        rounded-[34px]
        border
        border-[#d8d9e4]
        bg-[#fbfbfe]
        p-0
        shadow-[0_40px_100px_rgba(8,8,20,0.26)]
      "
    >
      <div
        className="grid"
        style={{
          minHeight: DASHBOARD_HEIGHT,
          gridTemplateColumns: '250px 1fr',
        }}
      >
        <aside className="border-r border-[#e5e7f0] bg-[#f7f7fb] px-8 py-9">
          <div className="mb-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7c4dff] to-[#5c2cff] font-semibold text-white">
              B
            </div>
            <div className="text-[2rem] font-semibold tracking-[-0.05em] text-[#4526b9]">
              brie ai
            </div>
          </div>

          <div className="mb-7 space-y-1 border-b border-[#e2e4ef] pb-7">
            {['Account', 'Overview', 'Admin', 'Custom Workflows'].map(
              (item) => (
                <div
                  key={item}
                  className="rounded-xl px-3 py-2.5 text-[15px] text-[#4b5167] transition-colors hover:bg-white"
                >
                  {item}
                </div>
              ),
            )}
          </div>

          <div className="space-y-6">
            <div>
              <div className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#9ea3ba]">
                Explore
              </div>
              <div className="space-y-1">
                {['Brands', 'Campaigns', 'Audience', 'Analytics'].map(
                  (item, index) => (
                    <div
                      key={item}
                      className={`rounded-xl px-4 py-3 text-[15px] font-medium transition-colors ${
                        index === 0
                          ? 'bg-white text-[#1f2333] shadow-[0_10px_24px_rgba(31,35,51,0.06)]'
                          : 'text-[#586079] hover:bg-white'
                      }`}
                    >
                      {item}
                    </div>
                  ),
                )}
              </div>
            </div>

            <div>
              <div className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#9ea3ba]">
                Publishing
              </div>
              <div className="space-y-1">
                {['Calendar', 'Approvals', 'Templates'].map((item) => (
                  <div
                    key={item}
                    className="rounded-xl px-4 py-3 text-[15px] text-[#586079] transition-colors hover:bg-white"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 bg-white px-8 py-7">
          <div className="mb-5 flex items-center justify-between border-b border-[#ececf4] pb-5">
            <div className="rounded-t-2xl border border-[#dddff0] border-b-white bg-white px-8 py-3 text-lg font-semibold text-[#2a2d39]">
              Brand Explorer
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-full border border-[#dfe2f0] px-4 py-2 text-sm text-[#5d647d]">
                Export
              </div>
              <div className="rounded-full bg-[#6933ff] px-4 py-2 text-sm font-medium text-white shadow-[0_12px_24px_rgba(105,51,255,0.24)]">
                Filter
              </div>
            </div>
          </div>

          <div className="mb-5 flex items-center gap-4">
            <h3 className="text-[2.2rem] font-semibold tracking-[-0.05em] text-[#171924]">
              Brands
            </h3>
            <div className="flex flex-1 items-center gap-3 rounded-full border border-[#e0e2ee] px-5 py-3 text-[#9197ac]">
              <Search className="h-5 w-5" />
              <span className="text-[15px]">Search brand names</span>
            </div>
          </div>

          <div className="overflow-hidden rounded-[26px] border border-[#e4e6f0]">
            <div className="grid grid-cols-[70px_1.5fr_1.1fr_1fr_110px] items-center bg-[#f7f7fb] px-6 py-4 text-sm font-medium text-[#7a8197]">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                <SlidersHorizontal className="h-4 w-4" />
              </div>
              <div>Brand Name</div>
              <div>Primary Category</div>
              <div>Estimated Reach</div>
              <div>Growth</div>
            </div>

            {brands.map((brand, index) => (
              <div
                key={brand.name}
                className={`grid grid-cols-[70px_1.5fr_1.1fr_1fr_110px] items-center border-t border-[#ececf4] px-6 py-5 transition-colors ${
                  index === 0 ? 'bg-[#f1ebff]' : 'bg-white hover:bg-[#fafafe]'
                }`}
              >
                <div className="flex items-center gap-3 text-[#6f7590]">
                  <Search className="h-5 w-5" />
                  <Circle className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[1.05rem] font-semibold text-[#242838]">
                    {brand.name}
                  </div>
                  <div className="mt-1 text-sm text-[#8e93a6]">
                    {brand.score}
                  </div>
                </div>
                <div>
                  <div className="font-medium text-[#2d3143]">
                    {brand.category}
                  </div>
                  <div className="mt-1 text-sm text-[#8e93a6]">
                    {brand.focus}
                  </div>
                </div>
                <div className="font-medium text-[#2d3143]">
                  {brand.reach}
                </div>
                <div className="font-medium text-[#4b2bd6]">
                  {brand.growth}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-[1.35fr_1fr] gap-4">
            <div className="rounded-[24px] border border-[#e4e6f0] bg-[#f8f8fd] p-5">
              <div className="mb-3 flex items-center gap-2 text-[#2a2d39]">
                <BarChart3 className="h-5 w-5 text-[#6933ff]" />
                <span className="font-semibold">Market snapshot</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  ['124', 'Brands tracked'],
                  ['32%', 'Avg growth'],
                  ['18', 'Campaigns live'],
                ].map(([value, label]) => (
                  <div
                    key={label}
                    className="rounded-2xl bg-white p-4 shadow-[0_10px_24px_rgba(24,28,40,0.05)]"
                  >
                    <div className="text-2xl font-semibold text-[#1c1f2b]">
                      {value}
                    </div>
                    <div className="mt-1 text-sm text-[#8b92a7]">
                      {label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[24px] border border-[#e4e6f0] bg-white p-5">
              <div className="mb-3 text-sm font-semibold uppercase tracking-[0.22em] text-[#8b92a7]">
                AI Assistant
              </div>
              <div className="rounded-2xl bg-[#f5f3ff] p-4 text-sm leading-6 text-[#4f5370]">
                Need campaign ideas for next month? Brie can surface winning themes, hooks, and platform-specific prompts.
              </div>
              <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#171924] py-3 text-sm font-medium text-white transition-opacity hover:opacity-92">
                Get Suggestions
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </main>
      </div>
    </motion.div>
  )
}

export function DashboardPreviewScaled({
  scale = 1,
}: {
  scale?: number
}) {
  return (
    <div className="relative flex w-full justify-center">
      <div
        style={{
          width: '100%',
          maxWidth: DASHBOARD_WIDTH * scale,
        }}
      >
        <DashboardPreview />
      </div>
    </div>
  )
}
