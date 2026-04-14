/**
 * Mailchimp Marketing API client (server-only).
 * Uses env: MAILCHIMP_API_KEY, MAILCHIMP_SERVER_PREFIX.
 * List/audience ID is passed per-call (from env MAILCHIMP_AUDIENCE_ID or site_settings).
 */

import crypto from 'crypto';

const API_BASE = 'https://{dc}.api.mailchimp.com/3.0';

function getConfig(): { apiKey: string; serverPrefix: string } | null {
  const apiKey = process.env.MAILCHIMP_API_KEY;
  const serverPrefix = process.env.MAILCHIMP_SERVER_PREFIX;
  if (!apiKey?.trim() || !serverPrefix?.trim()) {
    return null;
  }
  return { apiKey: apiKey.trim(), serverPrefix: serverPrefix.trim() };
}

function subscriberHash(email: string): string {
  return crypto.createHash('md5').update(email.toLowerCase().trim()).digest('hex');
}

async function request<T>(
  method: string,
  path: string,
  body?: object
): Promise<{ data?: T; error?: string; status?: number }> {
  const config = getConfig();
  if (!config) {
    return { error: 'Mailchimp not configured (missing MAILCHIMP_API_KEY or MAILCHIMP_SERVER_PREFIX)' };
  }

  const url = `${API_BASE.replace('{dc}', config.serverPrefix)}${path}`;
  const auth = Buffer.from(`anystring:${config.apiKey}`).toString('base64');

  try {
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let data: unknown;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!res.ok) {
      const message =
        typeof data === 'object' && data !== null && 'detail' in data
          ? String((data as { detail: unknown }).detail)
          : text || res.statusText;
      return { error: message, status: res.status };
    }

    return { data: data as T };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { error: `Request failed: ${message}` };
  }
}

export interface ListInfo {
  id: string;
  name: string;
}

/**
 * Verify connection and optionally fetch list details.
 */
export async function getList(listId: string): Promise<{ list?: ListInfo; error?: string; status?: number }> {
  const result = await request<{ id: string; name: string }>('GET', `/lists/${listId}`);
  if (result.error) return { error: result.error, status: result.status };
  if (!result.data) return { error: 'No data returned' };
  return { list: { id: result.data.id, name: result.data.name } };
}

/**
 * Get all audiences/lists for the authenticated Mailchimp account.
 */
export async function listAudiences(): Promise<{ audiences?: ListInfo[]; error?: string; status?: number }> {
  const result = await request<{ lists?: Array<{ id: string; name: string }> }>(
    'GET',
    '/lists?count=100'
  );
  if (result.error) return { error: result.error, status: result.status };
  const lists = Array.isArray(result.data?.lists) ? result.data.lists : [];
  return {
    audiences: lists
      .filter((l) => !!l?.id && !!l?.name)
      .map((l) => ({ id: l.id, name: l.name })),
  };
}

export interface AddOrUpdateMemberOptions {
  email: string;
  status?: 'subscribed' | 'pending' | 'unsubscribed' | 'cleaned';
  mergeFields?: { FNAME?: string; LNAME?: string };
}

/**
 * Add or update a list member (idempotent). Uses PUT so existing members are updated.
 */
export async function addOrUpdateMember(
  listId: string,
  options: AddOrUpdateMemberOptions
): Promise<{ success: boolean; error?: string }> {
  const { email, status = 'subscribed', mergeFields } = options;
  const hash = subscriberHash(email);
  const result = await request<unknown>('PUT', `/lists/${listId}/members/${hash}`, {
    email_address: email.toLowerCase().trim(),
    status_if_new: status,
    status,
    merge_fields: mergeFields ?? {},
  });
  if (result.error) return { success: false, error: result.error };
  return { success: true };
}

/**
 * Check if Mailchimp is configured (env only; does not validate key).
 */
export function isConfigured(): boolean {
  return getConfig() !== null;
}
