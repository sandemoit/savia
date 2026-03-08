const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';
const BUILD_TOKEN = process.env.NEXT_PUBLIC_ADMIN_TOKEN || '';

function readAdminToken() {
  if (typeof window === 'undefined') {
    return BUILD_TOKEN;
  }

  return window.localStorage.getItem('savia_admin_token') || BUILD_TOKEN;
}

export async function apiRequest(path, options = {}) {
  const { body, headers = {}, ...rest } = options;
  const token = readAdminToken();
  const baseUrl = API_BASE_URL.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const fixedPath =
    baseUrl.endsWith('/api') && normalizedPath.startsWith('/api/')
      ? normalizedPath.slice(4)
      : normalizedPath;

  const response = await fetch(`${baseUrl}${fixedPath}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-admin-token': token } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const payload = await response.json();
      if (payload?.error) {
        errorMessage = payload.error;
      }
    } catch (_error) {
      // Keep fallback message.
    }
    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}
