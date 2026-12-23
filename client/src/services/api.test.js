import { describe, expect, it } from 'vitest';

import api from './api';
import { productService } from './productService';

it('preserves the actual product photo as multipart data through Axios serialization', async () => {
  const original = api.defaults.adapter;
  const body = new FormData();
  body.append('images', new File(['photo'], 'product.webp', { type: 'image/webp' }));
  try {
    api.defaults.adapter = async config => {
      expect(config.data).toBe(body);
      expect(config.data.get('images').name).toBe('product.webp');
      return { config, status: 200, headers: {}, data: { success: true } };
    };
    await productService.uploadImages('product-id', body);
  } finally { api.defaults.adapter = original; }
});

// Axios exposes registered interceptors on `.handlers` — grabbing the
// rejection handler directly lets us test the error-normalization logic
// without needing a real network layer.
const rejectedHandler = api.interceptors.response.handlers[0].rejected;

describe('api response interceptor — network/timeout error messaging', () => {
  it('replaces a raw "Network Error" (no response) with an actionable cold-start message', async () => {
    const networkError = { message: 'Network Error', config: { url: '/auth/login' } };

    await expect(rejectedHandler(networkError)).rejects.toMatchObject({
      message: expect.stringMatching(/couldn.t reach nexora.s servers/i),
    });
  });

  it('replaces an axios timeout error the same way', async () => {
    const timeoutError = { message: 'timeout of 15000ms exceeded', code: 'ECONNABORTED', config: { url: '/products' } };

    await expect(rejectedHandler(timeoutError)).rejects.toMatchObject({
      message: expect.stringMatching(/couldn.t reach nexora.s servers/i),
    });
  });

  it('does NOT rewrite a real server error response (e.g. wrong credentials)', async () => {
    const authError = {
      message: 'Request failed with status code 401',
      response: { status: 401, data: { message: 'Invalid credentials' } },
      config: { url: '/auth/login' },
    };

    await expect(rejectedHandler(authError)).rejects.toMatchObject({
      message: 'Invalid credentials',
    });
  });

  it('does NOT rewrite the VITE_API_URL misconfiguration error', async () => {
    const configError = { message: 'VITE_API_URL is missing from the production deployment.', code: 'API_CONFIGURATION_ERROR' };

    await expect(rejectedHandler(configError)).rejects.toMatchObject({
      message: 'VITE_API_URL is missing from the production deployment.',
    });
  });
});

describe('api response interceptor — 401 redirect scope', () => {
  it('does not redirect guests on public/guest pages when the session probe 401s', async () => {
    for (const path of ['/checkout', '/cart', '/contact', '/privacy-policy', '/guest-receipt']) {
      window.history.pushState({}, '', path);
      const probeError = {
        message: 'Request failed with status code 401',
        response: { status: 401, data: { message: 'Not authenticated' } },
        config: { url: '/auth/me', _retry: true },
      };
      await expect(rejectedHandler(probeError)).rejects.toMatchObject({ message: 'Not authenticated' });
      expect(window.location.pathname).toBe(path);
    }
  });
});
