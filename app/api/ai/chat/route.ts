import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/ai/chat
 *
 * Streaming proxy: forwards the chat request to the Hono backend and pipes
 * the SSE stream back to the browser intact — no buffering.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const authHeader = req.headers.get('authorization') || '';

    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const targetUrl = `${backendUrl}/api/ai/chat`;

    const backendRes = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      body: JSON.stringify(body),
      // @ts-ignore — Next.js edge/node fetch supports duplex
      duplex: 'half',
    });

    // If backend returned a non-streaming error, pass it through as JSON
    const contentType = backendRes.headers.get('content-type') || '';
    if (!contentType.includes('text/event-stream')) {
      const data = await backendRes.json().catch(() => ({
        error: 'AI service temporarily unavailable.',
      }));
      return NextResponse.json(data, { status: backendRes.status });
    }

    // Pipe the SSE stream directly to the browser
    return new NextResponse(backendRes.body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (err) {
    console.error('[/api/ai/chat proxy] Error:', err);
    return NextResponse.json(
      { error: 'AI service temporarily unavailable.' },
      { status: 502 }
    );
  }
}
