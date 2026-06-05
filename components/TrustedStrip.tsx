import Image from 'next/image'
import { tools } from '@/data/mock'

export default function TrustedStrip() {
  return (
    <section className="px-6 pb-14 pt-8">
      <div className="mx-auto max-w-[1780px]">
        <p className="mb-6 text-center text-xs font-medium uppercase tracking-[0.35em] text-white/45">
          Trusted By
        </p>

        <div className="grid overflow-hidden rounded-[28px] border border-white/12 bg-[#121420]/55 backdrop-blur-sm md:grid-cols-3 lg:grid-cols-6">
          {tools.map((tool) => (
            <div
              key={tool.name}
              className="flex min-h-[108px] items-center justify-center border-b border-white/10 px-6 opacity-75 transition-all hover:bg-white/4 hover:opacity-100 md:border-r md:border-b-0 last:md:border-r-0"
            >
              <Image
                src={tool.logo}
                alt={tool.name}
                width={120}
                height={40}
                className="h-8 w-auto object-contain brightness-0 invert"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
