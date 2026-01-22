export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData } from '@/lib/utils';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const payPeriod = await prisma.payPeriod.findUnique({
      where: { id: params.id },
      include: {
        timesheetEntries: {
          include: { employee: true },
          orderBy: { date: 'asc' },
        },
        payrollRuns: {
          orderBy: { createdAt: 'desc' },
        },
        bonuses: {
          include: { employee: true },
        },
        deductions: {
          include: { employee: true },
        },
      },
    });

    if (!payPeriod) {
      return NextResponse.json({ error: 'Pay period not found' }, { status: 404 });
    }

    return NextResponse.json(serializeData(payPeriod));
  } catch (error) {
    console.error('Get pay period error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { name, startDate, endDate, status } = body ?? {};

    const payPeriod = await prisma.payPeriod.update({
      where: { id: params.id },
      data: {
        name,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        status,
      },
    });

    return NextResponse.json(serializeData(payPeriod));
  } catch (error) {
    console.error('Update pay period error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.payPeriod.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete pay period error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
