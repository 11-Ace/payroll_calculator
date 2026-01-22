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

    const deductions = await prisma.deduction.findMany({
      where,
      include: {
        employee: true,
        payPeriod: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(serializeData(deductions));
  } catch (error) {
    console.error('Get deductions error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { employeeId, payPeriodId, type, amount, reason, appliesTo } = body ?? {};

    if (!employeeId || !payPeriodId || !type || amount === undefined || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const deduction = await prisma.deduction.create({
      data: {
        employeeId,
        payPeriodId,
        type,
        amount: Number(amount),
        reason,
        appliesTo: appliesTo ?? 'gross',
      },
      include: {
        employee: true,
        payPeriod: true,
      },
    });

    return NextResponse.json(serializeData(deduction));
  } catch (error) {
    console.error('Create deduction error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
