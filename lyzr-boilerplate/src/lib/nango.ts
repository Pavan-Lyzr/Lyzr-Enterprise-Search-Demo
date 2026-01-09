/**
 * Nango frontend SDK client
 * Handles OAuth flows directly in the frontend
 */
import Nango from '@nangohq/frontend';

// Nango configuration - these should match your backend .env
const NANGO_HOST = process.env.NEXT_PUBLIC_NANGO_HOST || 'https://lyzr-nango.erzn1h.easypanel.host';
const NANGO_PUBLIC_KEY = process.env.NEXT_PUBLIC_NANGO_PUBLIC_KEY || '0088e49d-e72c-4f37-81d6-07e1b7c0b6d3';

// Initialize Nango client
export const nango = new Nango({ 
  host: NANGO_HOST, 
  publicKey: NANGO_PUBLIC_KEY 
});

/**
 * Authenticate with a provider using Nango
 * @param provider - Provider name (e.g., 'google')
 * @param connectionId - Unique connection identifier (usually connector_id)
 * @returns Promise with connection details
 */
export async function authenticateWithNango(
  provider: string,
  connectionId: string
): Promise<{ providerConfigKey: string; connectionId: string }> {
  return nango.auth(provider, connectionId);
}

/**
 * Get Google OAuth scopes based on connector type
 */
export function getGoogleScopes(connectorType: string): string[] {
  switch (connectorType) {
    case 'gmail':
      return ['https://www.googleapis.com/auth/gmail.readonly'];
    case 'google-calendar':
      return ['https://www.googleapis.com/auth/calendar.readonly'];
    case 'google-drive':
      return [
        'https://www.googleapis.com/auth/drive.readonly',
        'https://www.googleapis.com/auth/drive.metadata.readonly'
      ];
    default:
      return [
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/calendar.readonly',
        'https://www.googleapis.com/auth/drive.readonly',
        'https://www.googleapis.com/auth/drive.metadata.readonly'
      ];
  }
}

