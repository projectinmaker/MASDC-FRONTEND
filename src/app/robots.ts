import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/dashboard', '/admin', '/login', '/register', '/register-status', '/converter/', '/topup', '/payment-status', '/mulai']
      }
    ]
  };
}
