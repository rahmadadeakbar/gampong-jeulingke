import { NextResponse } from 'next/server';

export async function GET() {
  return new NextResponse('pong', {
    status: 200,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    },
  });
}
