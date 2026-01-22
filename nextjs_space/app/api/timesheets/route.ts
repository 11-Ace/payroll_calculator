export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData } from '@/lib/utils';
import { validateTimesheetEntry } from '@/lib/payroll-engine';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const payPeriodId = searchParams.get('payPeriodId');
    const employeeId = searchParams.get('employeeId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const where: any = {};
    if (payPeriodId) where.payPeriodId = payPeriodId;
    if (employeeId) where.employeeId = employeeId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    const timesheets = await prisma.timesheetEntry.findMany({
      where,
      include: {
        employee: true,
        payPeriod: true,
      },
      orderBy: [{ date: 'asc' }, { employee: { fullName: 'asc' } }],
    });

    return NextResponse.json(serializeData(timesheets));
  } catch (error) {
    console.error('Get timesheets error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { employeeId, payPeriodId, date, hoursWorked, workType, note } = body ?? {};

    if (!employeeId || !payPeriodId || !date || hoursWorked === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check if pay period is finalized
    const payPeriod = await prisma.payPeriod.findUnique({
      where: { id: payPeriodId },
    });

    if (!payPeriod) {
      return NextResponse.json({ error: 'Pay period not found' }, { status: 404 });
    }

    // Validate timesheet entry
    const validation = validateTimesheetEntry(
      Number(hoursWorked),
      payPeriod.status === 'finalized'
    );

    if (!validation.valid) {
      return NextResponse.json({ errors: validation.errors }, { status: 400 });
    }

    const timesheet = await prisma.timesheetEntry.create({
      data: {
        employeeId,
        payPeriodId,
        date: new Date(date),
        hoursWorked: Number(hoursWorked),
        workType: workType ?? 'regular',
        note: note ?? null,
      },
      include: {
        employee: true,
        payPeriod: true,
      },
    });

    return NextResponse.json(serializeData(timesheet));
  } catch (error) {
    console.error('Create timesheet error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
