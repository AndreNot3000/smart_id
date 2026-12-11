import { NextRequest, NextResponse } from 'next/server';

const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * GET /api/ai/history
 * Returns last 30 messages for the authenticated user.
 */
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const backendRes = await fetch(`${backendUrl}/api/ai/history`, {
      headers: authHeader ? { Authorization: authHeader } : {},
    });
    const data = await backendRes.json();
    return NextResponse.json(data, { status: backendRes.status });
  } catch (err) {
    console.error('[/api/ai/history GET proxy] Error:', err);
    return NextResponse.json({ messages: [] });
  }
}

/**
 * POST /api/ai/history
 * Appends a message pair to the user's conversation history.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const authHeader = req.headers.get('authorization') || '';
    const backendRes = await fetch(`${backendUrl}/api/ai/history`, {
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
    console.error('[/api/ai/history POST proxy] Error:', err);
    return NextResponse.json({ error: 'Failed to save history' }, { status: 502 });
  }
}

/**
 * DELETE /api/ai/history
 * Clears the user's conversation history.
 */
export async function DELETE(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const backendRes = await fetch(`${backendUrl}/api/ai/history`, {
      method: 'DELETE',
      headers: authHeader ? { Authorization: authHeader } : {},
    });
    const data = await backendRes.json();
    return NextResponse.json(data, { status: backendRes.status });
  } catch (err) {
    console.error('[/api/ai/history DELETE proxy] Error:', err);
    return NextResponse.json({ error: 'Failed to clear history' }, { status: 502 });
  }
}
