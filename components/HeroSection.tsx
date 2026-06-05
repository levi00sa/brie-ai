'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import Button from './Button'

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden px-6 pb-10 pt-14 lg:pt-24">
      <div className="mx-auto max-w-[1780px]">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative mx-auto max-w-5xl text-center"
        >
          <div className="mb-8 inline-flex items-center rounded-full border border-white/15 bg-white/6 px-4 py-2 text-sm text-white/75 shadow-sm backdrop-blur-sm">
            AI market planning for creators and modern brands
          </div>

          <h1 className="mx-auto max-w-5xl text-5xl font-semibold leading-[0.95] tracking-[-0.06em] text-white sm:text-6xl lg:text-[6.1rem]">
            Content Strategy,
            <br />
            Made Simple
          </h1>

          <p className="mx-auto mt-7 max-w-3xl text-lg leading-8 text-white/72 sm:text-[1.35rem] sm:leading-9">
            Accessible planning, research, and publishing workflows for teams that want to move faster without losing brand clarity.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Button
              className="rounded-2xl bg-gradient-to-r from-[#7c4dff] to-[#5f2bff] px-10 py-4 text-base font-semibold shadow-[0_18px_40px_rgba(110,76,255,0.35)]"
              asChild
            >
              <Link href="/signup">Start Now</Link>
            </Button>

            <Button
              variant="ghost"
              className="rounded-2xl border-white/20 px-10 py-4 text-base text-white hover:bg-white/8"
            >
              Watch Demo
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
