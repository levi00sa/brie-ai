import { cookies } from 'next/headers'

export type AuthSession = { //
  name: string
  email: string
}

export type OnboardingProfile = {
  brandName: string
  brandVoice?: string
  planName: string
  niche: string
  audience: string
  goal: string
  pillars: string[]
  platforms: string[]
  integrations?: {
    notion?: {
      isEnabled: boolean
      databaseId?: string
      autoSync?: boolean
    }
  }
}

const sessionCookieName = 'brie_session'
const profileCookieName = 'brie_profile'
const maxAge = 60 * 60 * 24 * 30 // 30 days in seconds

export async function getAuthSession() {
  return readCookie<AuthSession>(sessionCookieName) // We can also verify the session here if needed, e.g. check if the session is still valid in the database or if the user has been deactivated. For simplicity, we will just return the session from the cookie.
}

export async function getOnboardingProfile() {
  return readCookie<OnboardingProfile>(profileCookieName) // Similar to getAuthSession, we can also verify the profile here if needed. For example, we could check if the profile is complete or if the user has made changes that require updating the profile. For now, we will just return the profile from the cookie.
}

export async function setAuthSession(session: AuthSession) {
  const cookieStore = await cookies()

  cookieStore.set(sessionCookieName, encodeCookie(session), { // For security, we set httpOnly to true so that the cookie cannot be accessed via JavaScript. This helps prevent XSS attacks. We also set SameSite to Lax to prevent CSRF attacks while still allowing the cookie to be sent on top-level navigations (which is needed for the Notion OAuth flow).
    httpOnly: true,
    maxAge,
    path: '/',
    sameSite: 'lax',
  })
}

export async function setOnboardingProfile(profile: OnboardingProfile) {
  const cookieStore = await cookies()

  cookieStore.set(profileCookieName, encodeCookie(profile), {
    httpOnly: true,
    maxAge,
    path: '/',
    sameSite: 'lax',
  })
}

export async function clearAuthState() { // clears both session and profile cookies, effectively signing the user out and resetting their onboarding state. This can be called when the user signs out or if we detect an invalid session/profile and want to force a reset.
  const cookieStore = await cookies()

  cookieStore.delete(sessionCookieName)
  cookieStore.delete(profileCookieName)
}

async function readCookie<T>(name: string) { // We read the cookie value and parse it as JSON. If the cookie is not found or if parsing fails, we return null. This function is used by both getAuthSession and getOnboardingProfile to retrieve their respective data from cookies.
  const cookieStore = await cookies()
  const value = cookieStore.get(name)?.value

  if (!value) {
    return null
  }

  try {
    return JSON.parse(decodeURIComponent(value)) as T
  } catch {
    return null
  }
}

function encodeCookie(value: unknown) { // We stringify the value as JSON and then encode it to ensure it can be safely stored in a cookie. This function is used by both setAuthSession and setOnboardingProfile to store their respective data in cookies.
  return encodeURIComponent(JSON.stringify(value))
}
