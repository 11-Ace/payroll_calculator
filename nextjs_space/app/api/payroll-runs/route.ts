export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData, toNumber } from '@/lib/utils';
import { calculatePayroll, EmployeeData, TimesheetData, BonusData, DeductionData } from '@/lib/payroll-engine';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const payPeriodId = searchParams.get('payPeriodId');

    const where: any = {};
    if (payPeriodId) where.payPeriodId = payPeriodId;

    const payrollRuns = await prisma.payrollRun.findMany({
      where,
      include: {
        payPeriod: true,
        lineItems: {
          include: { employee: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(serializeData(payrollRuns));
  } catch (error) {
    console.error('Get payroll runs error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { payPeriodId } = body ?? {};

    if (!payPeriodId) {
      return NextResponse.json({ error: 'Pay period ID is required' }, { status: 400 });
    }

    // Get pay period
    const payPeriod = await prisma.payPeriod.findUnique({
      where: { id: payPeriodId },
    });

    if (!payPeriod) {
      return NextResponse.json({ error: 'Pay period not found' }, { status: 404 });
    }

    // Create payroll run
    const payrollRun = await prisma.payrollRun.create({
      data: {
        payPeriodId,
        status: 'draft',
        grossTotal: 0,
        deductionsTotal: 0,
        netTotal: 0,
      },
      include: {
        payPeriod: true,
      },
    });

    return NextResponse.json(serializeData(payrollRun));
  } catch (error) {
    console.error('Create payroll run error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
