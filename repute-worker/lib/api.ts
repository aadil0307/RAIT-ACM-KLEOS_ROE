import * as SecureStore from 'expo-secure-store';

let API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:3000';
if (API_BASE_URL && !API_BASE_URL.startsWith('http://') && !API_BASE_URL.startsWith('https://')) {
  API_BASE_URL = `http://${API_BASE_URL}`;
}

export async function getAuthToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync('worker_token');
  } catch (error) {
    console.error('SecureStore retrieve failed:', error);
    return null;
  }
}

export async function setAuthToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync('worker_token', token);
  } catch (error) {
    console.error('SecureStore save failed:', error);
  }
}

export async function clearAuthToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync('worker_token');
  } catch (error) {
    console.error('SecureStore delete failed:', error);
  }
}

interface RequestOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
  isMultipart?: boolean;
}

export async function apiFetch(endpoint: string, options: RequestOptions = {}): Promise<any> {
  const url = `${API_BASE_URL}${endpoint}`;
  const method = options.method || 'GET';
  const token = await getAuthToken();

  const headers: Record<string, string> = {
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const fetchOptions: RequestInit = {
    method,
    headers,
  };

  if (options.body) {
    if (options.isMultipart) {
      fetchOptions.body = options.body;
      // Fetch will auto-set boundary when multipart body is FormData
    } else {
      headers['Content-Type'] = 'application/json';
      fetchOptions.body = JSON.stringify(options.body);
    }
  }

  console.log(`[API] Fetching ${method} ${url}`);
  try {
    const response = await fetch(url, fetchOptions);
    const text = await response.text();
    
    let json: any = {};
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = { raw: text };
      }
    }

    if (!response.ok) {
      throw new Error(json.error || `HTTP error ${response.status}`);
    }

    return json;
  } catch (error: any) {
    console.error(`[API] Fetch failed for ${method} ${endpoint}:`, error.message || error);
    throw error;
  }
}
