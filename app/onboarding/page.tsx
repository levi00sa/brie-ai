import Image from 'next/image'
import { redirect } from 'next/navigation'

import { completeOnboardingAction } from '@/app/actions'
import { getAuthSession, getOnboardingProfile } from '@/lib/auth/session'

const platformOptions = ['Instagram', 'TikTok', 'Facebook', 'LinkedIn']

export default async function OnboardingPage() { // We check for an existing auth session to determine if the user is already signed in. If no session is found, we redirect them to the login page since they need to sign in before completing onboarding. If a session exists, we then check for the onboarding profile to see if they've already completed onboarding. If the profile exists, we redirect them to the dashboard; otherwise, we allow them to complete the onboarding form. This flow ensures that only authenticated users can access the onboarding page and that returning users are taken directly to their dashboard without unnecessary steps.
  const session = await getAuthSession()

  if (!session) {
    redirect('/login') // If there's no auth session, we redirect the user to the login page. This ensures that only authenticated users can access the onboarding page, which is important because the onboarding data needs to be associated with a specific user and workspace. By enforcing this check at the beginning of the onboarding page, we can prevent unauthorized access and ensure that all onboarding data is properly linked to a valid user session.
  }

  const profile = await getOnboardingProfile() // After confirming that the user is authenticated, we check for the onboarding profile to determine if they've already completed the onboarding process. If the profile exists, it means they've already provided their brand and audience information, so we can redirect them to the dashboard where they can start using the app. If the profile does not exist, we allow them to stay on the onboarding page and complete the form. This check helps create a smooth experience for returning users by taking them directly to their dashboard without having to go through onboarding again, while still ensuring that new users complete the necessary setup before accessing the main features of the app.

  if (profile) { // If the onboarding profile already exists, it means the user has completed onboarding, so we can redirect them to the dashboard. This provides a seamless experience for returning users, allowing them to access their dashboard directly without having to go through the onboarding process again. By checking for the profile at this stage, we can ensure that users are taken to the appropriate page based on their onboarding status, enhancing usability and reducing friction for returning users.
    redirect('/')
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] px-4 py-8 text-[#111827] sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center">
        <section className="grid w-full overflow-hidden rounded-[32px] border border-[#e5e9f2] bg-white shadow-[0_24px_80px_rgba(15,23,42,0.08)] lg:grid-cols-[0.9fr_1.1fr]">
          <div className="bg-[#fbfcfe] p-8 sm:p-10">
            <Image
              src="/logos/brie-logo.svg"
              alt="Brie AI Logo"
              width={48}
              height={48}
              className="h-12 w-12"
            />
            <p className="mt-14 text-sm font-semibold uppercase tracking-[0.16em] text-[#8f96ab]">
              Onboarding
            </p>
            <h1 className="mt-3 text-5xl font-semibold tracking-[-0.06em] text-[#111318]">
              Shape Sage around your brand
            </h1>
            <p className="mt-5 max-w-md text-lg leading-8 text-[#667085]">
              This becomes the source data for your dashboard, calendar, ideas, and content pillars.
            </p>
          </div>

          <form action={completeOnboardingAction} className="grid gap-5 p-8 sm:p-10">
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-[#344054]">Brand name</span>
                <input
                  required
                  name="brandName"
                  placeholder={`${session.name}'s Brand`}
                  className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-[#344054]">Niche</span>
                <input
                  required
                  name="niche"
                  placeholder="Content strategy for solo founders"
                  className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-sm font-medium text-[#344054]">Audience</span>
              <input
                required
                name="audience"
                placeholder="Busy creators who want consistent content without burnout"
                className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[#344054]">Primary goal</span>
              <textarea
                required
                name="goal"
                rows={3}
                placeholder="Grow awareness and turn educational posts into consultations."
                className="mt-2 w-full resize-none rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm leading-6 outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[#344054]">Content pillars</span>
              <input
                required
                name="pillars"
                placeholder="Education, Behind the Scenes, Client Wins, Tools"
                className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3.5 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10"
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
                      defaultChecked={platform === 'Instagram' || platform === 'TikTok'}
                      className="h-4 w-4 accent-[#2d6df6]"
                    />
                    <span>{platform}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button className="mt-3 rounded-2xl bg-[#111318] px-5 py-4 text-sm font-semibold text-white hover:bg-[#1b1f27]">
              Create Dashboard
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}
