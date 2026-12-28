import type { VercelRequest, VercelResponse } from '@vercel/node';

export function sendError(res: VercelResponse, status: number, message: string, details?: any) {
  res.status(status).json({
    error: message,
    ...(details ? { details } : {}),
  });
}

export function getRoutePath(req: VercelRequest): string {
  const rawUrl = req.url || '/';
  const pathname = rawUrl.split('?')[0];
  return pathname.replace(/^\/api/, '') || '/';
}

export function matchRoute(pattern: string, pathname: string): Record<string, string> | null {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = pathname.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i++) {
    const pat = patternParts[i];
    const val = pathParts[i];
    if (pat.startsWith(':')) {
      params[pat.slice(1)] = decodeURIComponent(val);
    } else if (pat !== val) {
      return null;
    }
  }
  return params;
}
