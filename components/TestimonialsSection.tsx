import { testimonials } from '@/data/mock'

export default function TestimonialsSection() {
  return (
    <section className="px-6 py-24">
      <div className="mx-auto max-w-[1780px]">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-white/45">
            What Creators Are Saying
          </p>
          <h2 className="mt-5 text-4xl font-semibold tracking-[-0.05em] text-white lg:text-6xl">
            Real results, real voices
          </h2>
          <p className="mt-5 text-lg leading-8 text-white/68">
            From solo VAs to growing brands, Brie helps teams stop guessing and start strategizing.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {testimonials.map((item) => (
            <div
              key={item.name}
              className={`rounded-[30px] border p-6 transition-all hover:-translate-y-1 ${
                item.featured
                  ? 'border-[#7c4dff]/35 bg-gradient-to-b from-[#17172d] to-[#111728] shadow-[0_26px_60px_rgba(72,46,196,0.18)]'
                  : 'border-white/10 bg-white/[0.04]'
              }`}
            >
              <div className="text-4xl leading-none text-[#9c7bff]">&ldquo;</div>
              <p className="mt-4 text-lg leading-8 text-white/76">
                {item.quote}
              </p>
              <div className="mt-8 flex items-center gap-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${item.accent} text-sm font-semibold text-white`}>
                  {item.initials}
                </div>
                <div>
                  <div className="font-semibold text-white">{item.name}</div>
                  <div className="text-sm text-white/45">{item.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
