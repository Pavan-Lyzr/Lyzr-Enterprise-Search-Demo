import { NextRequest, NextResponse } from 'next/server';

/**
 * OAuth callback handler for Google connectors
 * This receives the OAuth callback and redirects to the connectors page
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const success = searchParams.get('success');
  const connectorId = searchParams.get('connector_id');
  const error = searchParams.get('error');

  // Redirect to connectors page with status
  const redirectUrl = new URL('/connectors', request.url);
  if (success === 'true' && connectorId) {
    redirectUrl.searchParams.set('connected', connectorId);
  } else if (error) {
    redirectUrl.searchParams.set('error', error);
  }

  return NextResponse.redirect(redirectUrl);
}

