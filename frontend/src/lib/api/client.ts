import { useAuthStore } from '@/lib/store/auth-store';
import { ApiError } from '@/lib/api/errors';

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000';

async function backendRequest<T>(path: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', body?: unknown): Promise<T> {
  const { accessToken, personalAccessToken } = useAuthStore.getState();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  if (personalAccessToken) {
    headers['X-Personal-Access-Token'] = personalAccessToken;
  }

  let response: Response;
  try {
    response = await fetch(`${backendUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch (error) {
    throw new ApiError(0, 'NETWORK_ERROR', error instanceof Error ? error.message : 'Network error', error);
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const backendCode = payload?.error?.code;
    const backendMessage = payload?.error?.message;

    const mappedCode =
      backendCode ||
      (response.status === 401
        ? 'UNAUTHORIZED'
        : response.status === 403
          ? 'FORBIDDEN'
          : response.status === 422
            ? 'VALIDATION_ERROR'
            : 'UNKNOWN_ERROR');

    if (response.status === 401) {
      useAuthStore.getState().clearTokens();
    }

    throw new ApiError(
      response.status,
      mappedCode,
      backendMessage || `Request failed with status ${response.status}`,
      payload,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function backendGet<T>(path: string): Promise<T> {
  return backendRequest<T>(path, 'GET');
}

export async function backendPost<T>(path: string, body?: unknown): Promise<T> {
  return backendRequest<T>(path, 'POST', body);
}

export async function backendPatch<T>(path: string, body?: unknown): Promise<T> {
  return backendRequest<T>(path, 'PATCH', body);
}

export async function backendDelete(path: string): Promise<void> {
  return backendRequest<void>(path, 'DELETE');
}
