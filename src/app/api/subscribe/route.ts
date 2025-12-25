import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function getCorsHeaders() {
    return {
        'Access-Control-Allow-Origin': '*', // For security, you can replace * with your WordPress URL later
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };
}

export async function OPTIONS() {
    return NextResponse.json({}, { headers: getCorsHeaders() });
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { subscription, userAgent, location } = body;

        if (!subscription || !subscription.endpoint) {
            return NextResponse.json({ error: 'Invalid subscription object' }, { status: 400, headers: getCorsHeaders() });
        }

        // Upsert the subscriber: if endpoint exists, update it; otherwise create a new one.
        const subscriber = await prisma.subscriber.upsert({
            where: { endpoint: subscription.endpoint },
            update: {
                p256dh: subscription.keys.p256dh,
                auth: subscription.keys.auth,
                userAgent: userAgent || null,
                location: location || null,
            },
            create: {
                endpoint: subscription.endpoint,
                p256dh: subscription.keys.p256dh,
                auth: subscription.keys.auth,
                userAgent: userAgent || null,
                location: location || null,
            },
        });

        return NextResponse.json({ success: true, subscriber }, { headers: getCorsHeaders() });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error('Subscription error:', err);
        return NextResponse.json({ error: 'Internal Server Error', details: err.message }, { status: 500, headers: getCorsHeaders() });
    }
}
