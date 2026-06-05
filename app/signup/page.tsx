import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { signUpAction } from '@/app/actions'
import { getAuthSession, getOnboardingProfile } from '@/lib/auth/session'

export default async function SignUpPage() {
  const session = await getAuthSession()

  if (session) {
    const profile = await getOnboardingProfile()
    redirect(profile ? '/' : '/onboarding')
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f7fb] px-4 py-10 text-[#111827]">
      <section className="grid w-full max-w-5xl overflow-hidden rounded-[32px] border border-[#e5e9f2] bg-white shadow-[0_24px_80px_rgba(15,23,42,0.08)] lg:grid-cols-[0.95fr_1.05fr]">
        <div className="bg-[#111318] p-8 text-white sm:p-10">
          <Image
            src="/logos/brie-logo.svg"
            alt="Brie AI Logo"
            width={48}
            height={48}
            className="h-12 w-12"
          />
          <h1 className="mt-16 text-5xl font-semibold tracking-[-0.06em]">
            Create your Brie AI workspace
          </h1>
          <p className="mt-5 max-w-md text-lg leading-8 text-white/68">
            Build a content dashboard around your brand, audience, and goals.
          </p>
        </div>

        <form action={signUpAction} className="p-8 sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#8f96ab]">
            Sign up
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-[#111318]">
            Start your workspace
          </h2>

          <label className="mt-8 block">
            <span className="text-sm font-medium text-[#344054]">Name</span>
            <input
              required
              name="name"
              autoComplete="name"
              placeholder="Jordan Lee"
              className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
            />
          </label>

          <label className="mt-5 block">
            <span className="text-sm font-medium text-[#344054]">Email</span>
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              placeholder="jordan@mybrand.com"
              className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
            />
          </label>

          <button className="mt-8 w-full rounded-2xl bg-[#111318] px-5 py-4 text-sm font-semibold text-white hover:bg-[#1b1f27]">
            Create Account
          </button>

          <p className="mt-6 text-center text-sm text-[#667085]">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-[#2d6df6] hover:text-[#1f56cc]">
              Sign in
            </Link>
          </p>
        </form>
      </section>
    </main>
  )
}
