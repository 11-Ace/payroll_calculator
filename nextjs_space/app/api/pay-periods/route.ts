export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData } from '@/lib/utils';

export async function GET() {
  try {
    const payPeriods = await prisma.payPeriod.findMany({
      orderBy: { startDate: 'desc' },
      include: {
        _count: {
          select: {
            timesheetEntries: true,
            payrollRuns: true,
          },
        },
      },
    });

    return NextResponse.json(serializeData(payPeriods));
  } catch (error) {
    console.error('Get pay periods error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, startDate, endDate, status } = body ?? {};

    if (!name || !startDate || !endDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const payPeriod = await prisma.payPeriod.create({
      data: {
        name,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        status: status ?? 'draft',
      },
    });

    return NextResponse.json(serializeData(payPeriod));
  } catch (error) {
    console.error('Create pay period error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
