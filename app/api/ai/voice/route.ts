import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/ai/voice
 *
 * Thin proxy: receives a lecturer voice transcript from the browser, forwards
 * it to the Hono backend at /api/ai/voice with the user's JWT, and returns
 * the structured intent response. Lecturer-only — the backend enforces this.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const authHeader = req.headers.get('authorization') || '';

    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const targetUrl = `${backendUrl}/api/ai/voice`;

    const backendRes = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      body: JSON.stringify(body),
    });

    const data = await backendRes.json();

    return NextResponse.json(data, { status: backendRes.status });
  } catch (err) {
    console.error('[/api/ai/voice proxy] Error:', err);
    return NextResponse.json(
      { error: 'AI voice service temporarily unavailable.' },
      { status: 502 }
    );
  }
}
