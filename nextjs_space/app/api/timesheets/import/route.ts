export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData } from '@/lib/utils';
import { validateTimesheetEntry } from '@/lib/payroll-engine';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { payPeriodId, entries } = body ?? {};

    if (!payPeriodId || !entries || !Array.isArray(entries)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check if pay period is finalized
    const payPeriod = await prisma.payPeriod.findUnique({
      where: { id: payPeriodId },
    });

    if (!payPeriod) {
      return NextResponse.json({ error: 'Pay period not found' }, { status: 404 });
    }

    if (payPeriod.status === 'finalized') {
      return NextResponse.json(
        { error: 'Cannot import timesheets for finalized pay period' },
        { status: 400 }
      );
    }

    const results: any[] = [];
    const errors: any[] = [];

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const { employeeCode, date, hoursWorked, workType, note } = entry ?? {};

      // Find employee by code
      const employee = await prisma.employee.findUnique({
        where: { employeeCode },
      });

      if (!employee) {
        errors.push({ row: i + 1, error: `Employee code '${employeeCode}' not found` });
        continue;
      }

      // Validate
      const validation = validateTimesheetEntry(Number(hoursWorked), false);
      if (!validation.valid) {
        errors.push({ row: i + 1, error: validation.errors.join(', ') });
        continue;
      }

      try {
        const timesheet = await prisma.timesheetEntry.create({
          data: {
            employeeId: employee.id,
            payPeriodId,
            date: new Date(date),
            hoursWorked: Number(hoursWorked),
            workType: workType ?? 'regular',
            note: note ?? null,
          },
        });
        results.push(serializeData(timesheet));
      } catch (err) {
        errors.push({ row: i + 1, error: 'Failed to create entry' });
      }
    }

    return NextResponse.json({
      imported: results.length,
      errors,
    });
  } catch (error) {
    console.error('Import timesheets error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
