import { features } from '@/data/mock'
import FeatureCard from './FeatureCard'

export default function FeaturesSection() {
  return (
    <section className="px-6 py-24">
      <div className="mx-auto max-w-[1780px] rounded-[34px] border border-white/12 bg-[#0d111d]/70 px-8 py-10 backdrop-blur-sm sm:px-12 sm:py-14">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-white/45">
            Platform Overview
          </p>
          <h2 className="mt-6 text-4xl font-semibold tracking-[-0.05em] text-white lg:text-6xl">
            Everything you need to plan campaigns that convert.
          </h2>

          <p className="mt-6 text-lg leading-8 text-white/68">
            From research to publishing, Brie gives your team one clear place to decide what to make next.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <FeatureCard
              key={feature.title}
              title={feature.title}
              description={feature.description}
              icon={feature.icon}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
