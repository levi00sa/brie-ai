import Link from 'next/link'
import Button from './Button'

export default function CtaBand() {
  return (
    <section className="px-6 py-24">
      <div className="mx-auto max-w-[1480px] overflow-hidden rounded-[38px] border border-white/10 bg-[#101526] px-8 py-14 text-center shadow-[0_30px_80px_rgba(0,0,0,0.28)] sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute" />
        <p className="text-xs font-medium uppercase tracking-[0.35em] text-white/45">
          Ready To Start
        </p>
        <h2 className="mx-auto mt-5 max-w-4xl text-4xl font-semibold tracking-[-0.05em] text-white lg:text-6xl">
          Plan smarter, not harder
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-white/68">
          Brie is more than a calendar. It is a strategist that learns your brand and improves every month.
        </p>
        <div className="mt-10 flex justify-center">
          <Button
            className="rounded-2xl bg-gradient-to-r from-[#7c4dff] to-[#5f2bff] px-10 py-4 text-base font-semibold shadow-[0_18px_40px_rgba(110,76,255,0.35)]"
            asChild
          >
            <Link href="/signup">Start Now</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
