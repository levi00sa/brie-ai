import { creationCards, strategyStack } from '@/data/mock'

export default function WorkflowSection() {
  return (
    <section className="px-6 pb-24">
      <div className="mx-auto grid max-w-[1780px] gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[36px] border border-white/10 bg-[#0c1120]/72 p-8 backdrop-blur-sm sm:p-12">
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-white/45">
            All Your Strategy
          </p>
          <h2 className="mt-5 text-4xl font-semibold tracking-[-0.05em] text-white lg:text-6xl">
            Everything you need to grow your brand
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-8 text-white/68">
            Brie connects discovery, planning, creation, and publishing into one focused workflow so you can move without tab-switching.
          </p>

          <div className="mt-10 space-y-4">
            {strategyStack.map((item, index) => {
              const Icon = item.icon

              return (
                <div
                  key={item.title}
                  className={`rounded-[26px] border p-6 transition-all ${
                    index === 0
                      ? 'border-[#7c4dff]/35 bg-[#15162a] shadow-[0_20px_50px_rgba(72,46,196,0.18)]'
                      : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="mt-1 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#6b35ff]/15 text-[#9c7bff]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 leading-7 text-white/65">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-[36px] border border-white/10 bg-gradient-to-b from-[#12162b]/92 to-[#0c1020]/90 p-8 backdrop-blur-sm sm:p-12">
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-white/45">
            Content Creation
          </p>
          <h2 className="mt-5 text-4xl font-semibold tracking-[-0.05em] text-white lg:text-6xl">
            Great content, in seconds
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-white/68">
            Stop staring at a blank caption. Sage generates ideas, hooks, captions, and tags in your voice for the platform you are publishing on.
          </p>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {creationCards.map((item) => {
              const Icon = item.icon

              return (
                <div
                  key={item.title}
                  className="rounded-[26px] border border-white/10 bg-white/[0.04] p-6 transition-all hover:-translate-y-1 hover:bg-white/[0.06]"
                >
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#6b35ff]/15 text-[#9c7bff]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-xl font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-3 leading-7 text-white/65">
                    {item.description}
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
