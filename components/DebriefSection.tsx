import { ArrowUpRight, Calendar, Pause, TrendingUp } from 'lucide-react'

const adjustments = [
  {
    icon: TrendingUp,
    text: 'Increase "Behind the Process" to 8 posts next month',
  },
  {
    icon: Pause,
    text: 'Rest lower-performing product feature content for one cycle',
  },
  {
    icon: Calendar,
    text: 'Shift Tuesday mornings toward carousel-led publishing',
  },
  {
    icon: ArrowUpRight,
    text: 'Test story-led hooks across the next four reels',
  },
]

export default function DebriefSection() {
  return (
    <section className="px-6 py-24">
      <div className="mx-auto max-w-[1780px] rounded-[36px] border border-white/10 bg-[#0a0f1d]/76 px-8 py-12 backdrop-blur-sm sm:px-12 sm:py-16">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-white/45">
            Sage Performance Intelligence
          </p>
          <h2 className="mt-5 text-4xl font-semibold tracking-[-0.05em] text-white lg:text-6xl">
            Your monthly strategy debrief
          </h2>
          <p className="mt-5 text-lg leading-8 text-white/68">
            Connect your account and let Sage explain what worked, what slipped, and what to change next month in plain language.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[30px] border border-white/10 bg-[#11172a] p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-4 border-b border-white/8 pb-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7c4dff] to-[#5c2cff] font-semibold text-white">
                S
              </div>
              <div>
                <div className="font-semibold text-white">Sage</div>
                <div className="text-sm text-white/50">Your content strategist</div>
              </div>
            </div>

            <div className="space-y-4 text-[15px] leading-7">
              <div className="max-w-[82%] rounded-[22px] rounded-bl-md bg-[#191f35] px-5 py-4 text-white/78">
                Your monthly debrief is ready. Want me to walk you through what the data is telling me?
              </div>
              <div className="ml-auto max-w-[72%] rounded-[22px] rounded-br-md bg-[#6b35ff] px-5 py-4 text-white">
                Yes please. What changed this month?
              </div>
              <div className="max-w-[88%] rounded-[22px] rounded-bl-md bg-[#191f35] px-5 py-4 text-white/78">
                Your behind-the-scenes posts earned nearly <span className="font-semibold text-[#b7a4ff]">3x more saves</span> than your tips content. I’m weighting next month toward more story-led content because the audience is responding to your process, not just quick wins.
              </div>
              <div className="max-w-[88%] rounded-[22px] rounded-bl-md bg-[#191f35] px-5 py-4 text-white/78">
                Carousel posts published on Tuesday mornings also outperformed every other format on reach. I flagged new slots in your upcoming calendar for that pattern.
              </div>
            </div>
          </div>

          <div className="grid gap-5">
            <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6">
              <h3 className="text-sm font-semibold uppercase tracking-[0.24em] text-white/45">
                Pillar performance
              </h3>
              <div className="mt-5 space-y-4">
                {[
                  ['Behind the Process', '3x saves', '92%'],
                  ['Educational Tips', 'avg', '48%'],
                  ['Product Features', 'resting', '24%'],
                ].map(([label, stat, width], index) => (
                  <div key={label}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="text-white/72">{label}</span>
                      <span className={index === 0 ? 'text-[#62df9a]' : 'text-white/45'}>{stat}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/8">
                      <div
                        className={`h-2 rounded-full ${index === 0 ? 'bg-[#62df9a]' : index === 1 ? 'bg-[#8f6fff]' : 'bg-white/20'}`}
                        style={{ width }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6">
              <h3 className="text-sm font-semibold uppercase tracking-[0.24em] text-white/45">
                Next month adjustments
              </h3>
              <div className="mt-5 space-y-3">
                {adjustments.map((item) => {
                  const Icon = item.icon

                  return (
                    <div
                      key={item.text}
                      className="flex items-start gap-3 rounded-2xl bg-white/[0.03] px-4 py-3 text-white/72"
                    >
                      <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-xl bg-[#6b35ff]/15 text-[#9c7bff]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <p className="leading-6">{item.text}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
