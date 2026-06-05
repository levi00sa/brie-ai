import { LucideIcon } from 'lucide-react'

interface Props {
  title: string
  description: string
  icon: LucideIcon
}

export default function FeatureCard({
  title,
  description,
  icon: Icon,
}: Props) {
  return (
    <div className="group rounded-[28px] border border-white/10 bg-white/5 p-8 text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/8 hover:shadow-soft">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6b35ff]/15 text-[#9c7bff]">
        <Icon />
      </div>

      <h3 className="mb-4 text-xl font-semibold">
        {title}
      </h3>

      <p className="leading-7 text-white/65">
        {description}
      </p>
    </div>
  )
}
