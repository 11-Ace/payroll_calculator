export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData } from '@/lib/utils';
import { validateTimesheetEntry } from '@/lib/payroll-engine';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { hoursWorked, workType, note } = body ?? {};

    // Get existing timesheet with pay period
    const existing = await prisma.timesheetEntry.findUnique({
      where: { id: params.id },
      include: { payPeriod: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Timesheet not found' }, { status: 404 });
    }

    // Validate
    const validation = validateTimesheetEntry(
      Number(hoursWorked),
      existing.payPeriod.status === 'finalized'
    );

    if (!validation.valid) {
      return NextResponse.json({ errors: validation.errors }, { status: 400 });
    }

    const timesheet = await prisma.timesheetEntry.update({
      where: { id: params.id },
      data: {
        hoursWorked: hoursWorked !== undefined ? Number(hoursWorked) : undefined,
        workType,
        note,
      },
      include: {
        employee: true,
        payPeriod: true,
      },
    });

    return NextResponse.json(serializeData(timesheet));
  } catch (error) {
    console.error('Update timesheet error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check if pay period is finalized
    const existing = await prisma.timesheetEntry.findUnique({
      where: { id: params.id },
      include: { payPeriod: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Timesheet not found' }, { status: 404 });
    }

    if (existing.payPeriod.status === 'finalized') {
      return NextResponse.json(
        { error: 'Cannot delete timesheet for finalized pay period' },
        { status: 400 }
      );
    }

    await prisma.timesheetEntry.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete timesheet error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
