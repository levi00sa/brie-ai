import { redirect } from 'next/navigation'

import { updateBrandSetupAction } from '@/app/actions'
import { getAuthSession, getOnboardingProfile } from '@/lib/auth/session'

const platformOptions = ['Instagram', 'TikTok', 'Facebook', 'LinkedIn']

export default async function BrandSetupPage() {
  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  const profile = await getOnboardingProfile()

  if (!profile) {
    redirect('/onboarding')
  }

  const brandVoice = profile.brandVoice ?? ''
  const pillarsValue = profile.pillars.join(', ')

  return (
    <main className="min-h-screen bg-[#f4f7fb] px-4 py-8 text-[#111827] sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#8f96ab]">
              Brand Setup
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.05em] text-[#111318] sm:text-5xl">
              Edit your brand profile
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-[#667085]">
              Keep your voice, audience, goals, and pillars current so the dashboard and AI stay accurate.
            </p>
          </div>
        </div>

        <section className="overflow-hidden rounded-[32px] border border-[#e5e9f2] bg-white shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
          <form action={updateBrandSetupAction} className="grid gap-5 p-8 sm:p-10">
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-[#344054]">Brand name</span>
                <input
                  required
                  name="brandName"
                  defaultValue={profile.brandName}
                  className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-[#344054]">Niche</span>
                <input
                  required
                  name="niche"
                  defaultValue={profile.niche}
                  className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-sm font-medium text-[#344054]">Brand voice</span>
              <textarea
                name="brandVoice"
                rows={4}
                defaultValue={brandVoice}
                placeholder="Confident, clear, friendly, and practical"
                className="mt-2 w-full resize-none rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm leading-6 outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
              />
              <div className="mt-3 rounded-2xl border border-dashed border-[#dfe4ee] bg-[#fbfcfe] px-4 py-4">
                <label className="block">
                  <span className="text-sm font-medium text-[#344054]">Upload brand voice (.md)</span>
                  <input
                    name="brandVoiceFile"
                    type="file"
                    accept=".md,text/markdown,text/plain"
                    className="mt-2 block w-full text-sm text-[#667085] file:mr-4 file:rounded-xl file:border-0 file:bg-[#111318] file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-white hover:file:bg-[#1b1f27]"
                  />
                </label>
                <p className="mt-3 text-sm leading-6 text-[#667085]">
                  Upload a markdown file to replace the brand voice field automatically.
                </p>
              </div>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[#344054]">Audience</span>
              <textarea
                required
                name="audience"
                rows={3}
                defaultValue={profile.audience}
                className="mt-2 w-full resize-none rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm leading-6 outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[#344054]">Primary goal</span>
              <textarea
                required
                name="goal"
                rows={3}
                defaultValue={profile.goal}
                className="mt-2 w-full resize-none rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm leading-6 outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[#344054]">Content pillars</span>
              <textarea
                required
                name="pillars"
                rows={3}
                defaultValue={pillarsValue}
                placeholder="Education, Behind the Scenes, Client Wins"
                className="mt-2 w-full resize-none rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm leading-6 outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
              />
            </label>

            <fieldset>
              <legend className="text-sm font-medium text-[#344054]">Platforms</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {platformOptions.map((platform) => (
                  <label
                    key={platform}
                    className="flex items-center gap-3 rounded-2xl border border-[#dfe4ee] px-4 py-3 text-sm font-medium text-[#344054]"
                  >
                    <input
                      name="platforms"
                      type="checkbox"
                      value={platform}
                      defaultChecked={profile.platforms.includes(platform)}
                      className="h-4 w-4 accent-[#2d6df6]"
                    />
                    <span>{platform}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[#667085]">
                Changes will update the dashboard, calendar generation, and profile cookies.
              </p>
              <button className="rounded-2xl bg-[#111318] px-5 py-4 text-sm font-semibold text-white hover:bg-[#1b1f27]">
                Save Changes
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  )
}
