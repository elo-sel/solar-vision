/**
 * Utilitário base para chamadas de API usando Fetch.
 * Inclui os headers de Dev Bypass apenas em desenvolvimento (ver utils/devAuth).
 */
import { getDevAuthHeaders } from '@/utils/devAuth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface RequestOptions extends RequestInit {
  params?: Record<string, string>;
}

export const apiClient = async <T = unknown>(endpoint: string, options: RequestOptions = {}): Promise<T> => {
  const { params, headers, ...rest } = options;
  
  // Montar URL com Query Params se houver
  let url = `${API_URL}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams(params);
    url += `?${searchParams.toString()}`;
  }

  // Headers Padrão + Dev Bypass
  const isFormData = options.body instanceof FormData;
  const defaultHeaders: Record<string, string> = { ...getDevAuthHeaders() };

  if (!isFormData) {
    defaultHeaders['Content-Type'] = 'application/json';
  }

  const config = {
    ...rest,
    headers: {
      ...defaultHeaders,
      ...headers,
    },
  };

  const response = await fetch(url, config);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Erro desconhecido' }));
    throw new Error(error.message || `Erro HTTP: ${response.status}`);
  }

  return response.json();
};
