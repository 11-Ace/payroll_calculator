export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData } from '@/lib/utils';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const payPeriodId = searchParams.get('payPeriodId');
    const employeeId = searchParams.get('employeeId');

    const where: any = {};
    if (payPeriodId) where.payPeriodId = payPeriodId;
    if (employeeId) where.employeeId = employeeId;

    const bonuses = await prisma.bonus.findMany({
      where,
      include: {
        employee: true,
        payPeriod: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(serializeData(bonuses));
  } catch (error) {
    console.error('Get bonuses error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { employeeId, payPeriodId, type, amount, reason } = body ?? {};

    if (!employeeId || !payPeriodId || !type || amount === undefined || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const bonus = await prisma.bonus.create({
      data: {
        employeeId,
        payPeriodId,
        type,
        amount: Number(amount),
        reason,
      },
      include: {
        employee: true,
        payPeriod: true,
      },
    });

    return NextResponse.json(serializeData(bonus));
  } catch (error) {
    console.error('Create bonus error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
