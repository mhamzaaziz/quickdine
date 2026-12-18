const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';
const TOKEN_STORAGE_KEY = 'quickdine_token';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiClientError(
      payload?.message ?? `Request failed (${response.status})`,
      response.status,
      payload?.code
    );
  }

  return payload.data as T;
}

export async function uploadImageFile(file: File): Promise<{
  url: string;
  publicId: string;
  storage: 'cloudinary' | 'local';
}> {
  const formData = new FormData();
  formData.append('image', file);
  return apiRequest('/uploads/image', {
    method: 'POST',
    body: formData,
  });
}

export function resolveMediaUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  // Handle relative /uploads/... when VITE_API_URL points to a separate backend origin
  if (API_BASE.startsWith('http')) {
    const origin = API_BASE.replace(/\/api\/?$/, '');
    return `${origin}${url}`;
  }
  return url;
}
