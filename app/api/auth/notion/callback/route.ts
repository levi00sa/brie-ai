import { NextRequest, NextResponse } from 'next/server'
import { getAuthSession, getOnboardingProfile } from '@/lib/auth/session'
import { getWorkspaceId, saveNotionIntegration } from '@/lib/dashboard/repository'
import { createNotionDatabase } from '@/lib/integrations/notion'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams // Notion will redirect back with a "code" parameter if the user authorized, and a "state" parameter that we sent in the initial auth request to prevent CSRF attacks. We will verify the state before proceeding.
    const code = searchParams.get('code') // State is used to prevent CSRF attacks. We will verify it later.
    const state = searchParams.get('state') // Notion may also return an error parameter if the user denied access or if something went wrong
    const error = searchParams.get('error') // If there's an error, we can redirect back with an error message

    if (error) {
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('notion_oauth_error', error, { maxAge: 10, path: '/' })
      return response
    }

    if (!code) {
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('notion_oauth_error', 'No authorization code', { maxAge: 10, path: '/' })
      return response
    }

    // Verify state
    const cookies = request.cookies
    const storedState = cookies.get('notion_oauth_state')?.value

    if (state !== storedState) {
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('notion_oauth_error', 'Invalid state parameter', { maxAge: 10, path: '/' })
      return response
    }

    // Exchange code for access token
    // Use the exact redirect_uri from env that's registered in Notion
    const redirectUri = process.env.NOTION_REDIRECT_URI || `${request.nextUrl.origin}/api/auth/notion/callback`
    const clientId = process.env.NOTION_CLIENT_ID
    const clientSecret = process.env.NOTION_CLIENT_SECRET

    if (!clientId || !clientSecret) {
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('notion_oauth_error', 'Notion credentials are not configured', { maxAge: 10, path: '/' })
      return response
    }

    // Create Basic auth header
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')

    const tokenResponse = await fetch('https://api.notion.com/v1/oauth/token', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      }),
    })

    if (!tokenResponse.ok) {
      console.error('Notion token exchange failed: HTTP', tokenResponse.status)
      const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
      response.cookies.set('notion_oauth_error', 'Notion credentials are invalid or expired', { maxAge: 10, path: '/' })
      return response
    }

    const tokenData = await tokenResponse.json() as {
      access_token: string
      refresh_token?: string
      workspace_id: string
      workspace_name?: string
    }

    // Get user session (from cookies)
    const session = await getAuthSession()
    const profile = await getOnboardingProfile()

    if (!session || !profile) {
      const response = NextResponse.redirect(`${request.nextUrl.origin}/login`)
      response.cookies.set('notion_oauth_error', 'Not authenticated', { maxAge: 10, path: '/' })
      return response
    }

    const workspaceId = getWorkspaceId(session, profile)

    // Create a database in Notion
    const databaseId = await createNotionDatabase(
      tokenData.access_token,
      tokenData.workspace_id,
      `${profile.brandName} - Content Calendar`,
    )

    // Save integration with refresh token and workspace ID
    await saveNotionIntegration(
      workspaceId,
      tokenData.access_token,
      databaseId,
      tokenData.refresh_token,
      tokenData.workspace_id,
    )

    const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
    response.cookies.set('notion_oauth_success', 'true', { maxAge: 10, path: '/' })
    response.cookies.delete('notion_oauth_state')

    return response
  } catch (error) {
    console.error('Notion OAuth callback error:', error)
    const errorMessage = error instanceof Error ? error.message : 'OAuth callback failed'
    const response = NextResponse.redirect(`${request.nextUrl.origin}/`)
    response.cookies.set('notion_oauth_error', errorMessage, { maxAge: 10, path: '/' })
    return response
  }
}
