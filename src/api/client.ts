// عميل HTTP خفيف ومتوافق مع React Native؛ لا يستخدم حزم Node مثل crypto/http.
const PRIMARY_API = 'https://services-sy.com';
const FALLBACK_API = 'https://services-sy.net';

type HttpMethod = 'get' | 'post' | 'put' | 'delete' | 'patch';

interface ApiClientConfig {
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
}

interface RequestConfig {
  headers?: Record<string, string>;
  timeout?: number;
}

class ApiClient {
  private currentApi = PRIMARY_API;
  private isUsingFallback = false;
  private readonly config: Required<ApiClientConfig>;

  constructor(config: ApiClientConfig = {}) {
    this.config = {
      timeout: config.timeout ?? 10000,
      retryAttempts: config.retryAttempts ?? 3,
      retryDelay: config.retryDelay ?? 1000,
    };
  }

  private async requestFrom(baseUrl: string, method: HttpMethod, url: string, data?: unknown, config: RequestConfig = {}) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
    const timeout = config.timeout ?? this.config.timeout;
    const timer = controller ? setTimeout(() => controller.abort(), timeout) : undefined;

    try {
      const response = await fetch(`${baseUrl}${url}`, {
        method: method.toUpperCase(),
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(config.headers ?? {}),
        },
        body: method === 'get' || method === 'delete' ? undefined : JSON.stringify(data ?? {}),
        signal: controller?.signal,
      });
      const text = await response.text();
      let payload: any = null;
      try {
        payload = text ? JSON.parse(text) : null;
      } catch {
        payload = text;
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return payload;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async request<T = any>(method: HttpMethod, url: string, data?: unknown, config?: RequestConfig): Promise<T> {
    try {
      const response = await this.requestFrom(PRIMARY_API, method, url, data, config);
      this.isUsingFallback = false;
      this.currentApi = PRIMARY_API;
      return response as T;
    } catch (primaryError) {
      console.warn('فشل الاتصال بالخادم الأساسي، تتم محاولة الخادم الاحتياطي', primaryError);
      try {
        const response = await this.requestFrom(FALLBACK_API, method, url, data, config);
        this.isUsingFallback = true;
        this.currentApi = FALLBACK_API;
        return response as T;
      } catch (fallbackError) {
        console.error('فشل الاتصال بالخادمين', fallbackError);
        throw new Error('فشل الاتصال بكلا الخادمين. تحقق من اتصالك بالإنترنت.');
      }
    }
  }

  get<T = any>(url: string, config?: RequestConfig): Promise<T> {
    return this.request<T>('get', url, undefined, config);
  }

  post<T = any>(url: string, data?: unknown, config?: RequestConfig): Promise<T> {
    return this.request<T>('post', url, data, config);
  }

  put<T = any>(url: string, data?: unknown, config?: RequestConfig): Promise<T> {
    return this.request<T>('put', url, data, config);
  }

  delete<T = any>(url: string, config?: RequestConfig): Promise<T> {
    return this.request<T>('delete', url, undefined, config);
  }

  patch<T = any>(url: string, data?: unknown, config?: RequestConfig): Promise<T> {
    return this.request<T>('patch', url, data, config);
  }

  getCurrentApi(): string {
    return this.currentApi;
  }

  isUsingFallbackServer(): boolean {
    return this.isUsingFallback;
  }

  getConnectionStatus() {
    return {
      current: this.currentApi,
      primary: PRIMARY_API,
      fallback: FALLBACK_API,
      isUsingFallback: this.isUsingFallback,
    };
  }
}

export const apiClient = new ApiClient();
export default apiClient;
