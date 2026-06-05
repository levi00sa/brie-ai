'use client'

import Image from 'next/image'
import Link from 'next/link'
import Button from './Button'
import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'

const navLinks = [
  'Why Brie AI?',
  'Features',
  'Resources',
]

const utilityLinks = [
  'Pricing',
]

export default function Navbar() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="sticky top-0 z-50 px-4 pt-4 sm:px-6"
    >
      <div className="mx-auto flex h-20 max-w-[1880px] items-center justify-between rounded-[26px] border border-white/10 bg-[#1c1d1f]/88 px-6 text-white shadow-[0_20px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Image
            src="/logos/brie-logo.svg"
            alt="Brie AI Logo"
            width={32}
            height={32}
            className="h-8 w-8"
          />
          <span className="text-xl font-semibold tracking-tight">
            BRIE AI
          </span>
        </div>

        <nav className="hidden items-center gap-10 xl:flex">
          {navLinks.map((link) => (
            <Link
              key={link}
              href="#"
              className="flex items-center gap-1 text-[15px] font-medium text-white/88 transition-colors hover:text-white"
            >
              {link}
              {link !== 'Pricing' && (
                <ChevronDown className="h-4 w-4 text-white/60" />
              )}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-8 lg:flex">
            {utilityLinks.map((link) => (
              <Link
                key={link}
                href="#"
                className="text-[15px] font-medium text-white/88 transition-colors hover:text-white"
              >
                {link}
              </Link>
            ))}
          </div>
          <Button
            variant="secondary"
            className="border-white/20 bg-white px-6 text-[#161616] hover:bg-white/90"
            asChild
          >
            <Link href="/signup">Sign Up</Link>
          </Button>
          <Button
            variant="ghost"
            className="border-white/45 px-6 text-white hover:bg-white/8"
            asChild
          >
            <Link href="/login">Sign In</Link>
          </Button>
        </div>
      </div>
    </motion.header>
  )
}
