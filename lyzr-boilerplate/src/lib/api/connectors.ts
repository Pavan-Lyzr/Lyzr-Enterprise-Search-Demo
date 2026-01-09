/**
 * API client for connector management
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface Connector {
  connector_id: string;
  org_id: string;
  source: string;
  name: string;
  description: string;
  status: 'connected' | 'disconnected' | 'syncing' | 'error';
  documents_fetched?: number;
  documents_indexed?: number;
  last_sync_at?: string;
  last_sync_error?: string;
  created_at: string;
  updated_at: string;
}

export interface ConnectorCreate {
  source: string;
  org_id: string;
  config?: Record<string, unknown>;
}

export async function getConnectors(orgId: string): Promise<Connector[]> {
  const response = await fetch(`${API_BASE_URL}/api/connectors?org_id=${orgId}`);
  if (!response.ok) {
    throw new Error('Failed to fetch connectors');
  }
  const data = await response.json();
  return data.data || [];
}

export async function getConnector(connectorId: string): Promise<Connector> {
  const response = await fetch(`${API_BASE_URL}/api/connectors/${connectorId}`);
  if (!response.ok) {
    throw new Error('Failed to fetch connector');
  }
  const data = await response.json();
  return data.data;
}

export async function createConnector(connector: ConnectorCreate): Promise<{ connector_id: string }> {
  const response = await fetch(`${API_BASE_URL}/api/connectors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(connector),
  });
  if (!response.ok) {
    throw new Error('Failed to create connector');
  }
  const data = await response.json();
  return data.data;
}

export async function initiateOAuth(connectorId: string, redirectUri: string): Promise<string> {
  const response = await fetch(
    `${API_BASE_URL}/api/connectors/${connectorId}/oauth?redirect_uri=${encodeURIComponent(redirectUri)}`
  );
  if (!response.ok) {
    throw new Error('Failed to initiate OAuth');
  }
  const data = await response.json();
  return data.auth_url;
}

export async function syncConnector(connectorId: string): Promise<unknown> {
  const response = await fetch(`${API_BASE_URL}/api/connectors/${connectorId}/sync`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error('Failed to sync connector');
  }
  const data = await response.json();
  return data.data;
}

export async function deleteConnector(connectorId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/connectors/${connectorId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error('Failed to delete connector');
  }
}

export async function getAvailableConnectors(): Promise<string[]> {
  const response = await fetch(`${API_BASE_URL}/api/connectors/available`);
  if (!response.ok) {
    throw new Error('Failed to fetch available connectors');
  }
  const data = await response.json();
  return data.data || [];
}

export interface Stats {
  total_documents: number;
  total_chunks: number;
  documents_by_source?: Record<string, number>;
}

export async function getStats(orgId?: string): Promise<Stats> {
  // Don't filter by org_id - show all documents and chunks in the database
  const url = `${API_BASE_URL}/api/stats`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch stats');
  }
  const data = await response.json();
  return data.data;
}

