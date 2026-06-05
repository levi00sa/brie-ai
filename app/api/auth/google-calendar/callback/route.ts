import { NextRequest, NextResponse } from 'next/server'
import { getAuthSession, getOnboardingProfile } from '@/lib/auth/session'
import {
  getGoogleCalendarIntegration,
  getWorkspaceId,
  saveOnboardingProfile,
  saveGoogleCalendarIntegration,
} from '@/lib/dashboard/repository'

const oauthNoticeMaxAge = 60

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const code = searchParams.get('code')
    const state = searchParams.get('state')
    const error = searchParams.get('error')

    if (error) {
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('google_calendar_oauth_error', error, { maxAge: oauthNoticeMaxAge, path: '/' })
      return response
    }

    if (!code) {
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('google_calendar_oauth_error', 'No authorization code', { maxAge: oauthNoticeMaxAge, path: '/' })
      return response
    }

    const storedState = request.cookies.get('google_oauth_state')?.value

    if (state !== storedState) {
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('google_calendar_oauth_error', 'Invalid state parameter', { maxAge: oauthNoticeMaxAge, path: '/' })
      return response
    }

    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET
    const redirectUri =
      process.env.GOOGLE_CALENDAR_REDIRECT_URI ||
      process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_REDIRECT_URI ||
      `${request.nextUrl.origin}/api/auth/google-calendar/callback`

    if (!clientId || !clientSecret) {
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('google_calendar_oauth_error', 'Google Calendar credentials are not configured', { maxAge: oauthNoticeMaxAge, path: '/' })
      return response
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    })

    if (!tokenResponse.ok) {
      console.error('Google Calendar token exchange failed: HTTP', tokenResponse.status)
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('google_calendar_oauth_error', 'Google Calendar credentials are invalid or expired', { maxAge: oauthNoticeMaxAge, path: '/' })
      return response
    }

    const tokenData = await tokenResponse.json() as {
      access_token: string
      refresh_token?: string
    }

    const calendarResponse = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    })

    if (!calendarResponse.ok) {
      console.error('Google Calendar lookup failed: HTTP', calendarResponse.status)
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('google_calendar_oauth_error', 'Unable to read your primary Google Calendar', { maxAge: oauthNoticeMaxAge, path: '/' })
      return response
    }

    await calendarResponse.json()

    const session = await getAuthSession()
    const profile = await getOnboardingProfile()

    if (!session || !profile) {
      const response = NextResponse.redirect(`${request.nextUrl.origin}/login`)
      response.cookies.set('google_calendar_oauth_error', 'Not authenticated', { maxAge: oauthNoticeMaxAge, path: '/' })
      return response
    }

    const workspaceId = getWorkspaceId(session, profile)
    await saveOnboardingProfile(session, profile)
    await saveGoogleCalendarIntegration(
      workspaceId,
      tokenData.access_token,
      tokenData.refresh_token,
    )

    const savedIntegration = await getGoogleCalendarIntegration(workspaceId)

    if (!savedIntegration) {
      throw new Error('Google Calendar connection could not be saved')
    }

    const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
    response.cookies.set('google_calendar_oauth_success', 'true', { maxAge: oauthNoticeMaxAge, path: '/' })
    response.cookies.delete('google_oauth_state')

    return response
  } catch (error) {
    console.error('Google Calendar OAuth callback error:', error)
    const errorMessage = error instanceof Error ? error.message : 'OAuth callback failed'
    const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
    response.cookies.set('google_calendar_oauth_error', errorMessage, { maxAge: oauthNoticeMaxAge, path: '/' })
    return response
  }
}
