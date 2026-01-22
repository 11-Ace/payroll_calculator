export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData, toNumber } from '@/lib/utils';
import { calculatePayroll, EmployeeData, TimesheetData, BonusData, DeductionData } from '@/lib/payroll-engine';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Get payroll run with pay period
    const payrollRun = await prisma.payrollRun.findUnique({
      where: { id: params.id },
      include: { payPeriod: true },
    });

    if (!payrollRun) {
      return NextResponse.json({ error: 'Payroll run not found' }, { status: 404 });
    }

    if (payrollRun.status === 'finalized') {
      return NextResponse.json(
        { error: 'Cannot recalculate finalized payroll run' },
        { status: 400 }
      );
    }

    // Get all active employees
    const employees = await prisma.employee.findMany({
      where: { status: 'active' },
    });

    // Get all timesheets for this pay period
    const timesheets = await prisma.timesheetEntry.findMany({
      where: { payPeriodId: payrollRun.payPeriodId },
    });

    // Get all bonuses and deductions for this pay period
    const bonuses = await prisma.bonus.findMany({
      where: { payPeriodId: payrollRun.payPeriodId },
    });

    const deductions = await prisma.deduction.findMany({
      where: { payPeriodId: payrollRun.payPeriodId },
    });

    // Delete existing line items
    await prisma.payrollLineItem.deleteMany({
      where: { payrollRunId: params.id },
    });

    let grossTotal = 0;
    let deductionsTotal = 0;
    let netTotal = 0;

    // Calculate payroll for each employee
    for (const emp of employees) {
      const employeeData: EmployeeData = {
        id: emp.id,
        fullName: emp.fullName,
        employeeCode: emp.employeeCode,
        payType: emp.payType as 'hourly' | 'salary',
        hourlyRate: toNumber(emp.hourlyRate),
        salaryPerPeriod: toNumber(emp.salaryPerPeriod),
        overtimeEligible: emp.overtimeEligible,
      };

      const employeeTimesheets: TimesheetData[] = timesheets
        .filter((ts) => ts.employeeId === emp.id)
        .map((ts) => ({
          date: ts.date.toISOString(),
          hoursWorked: toNumber(ts.hoursWorked),
          workType: ts.workType as 'regular' | 'overtime' | 'holiday',
        }));

      const employeeBonuses: BonusData[] = bonuses
        .filter((b) => b.employeeId === emp.id)
        .map((b) => ({
          type: b.type as 'fixed' | 'percent',
          amount: toNumber(b.amount),
          reason: b.reason,
        }));

      const employeeDeductions: DeductionData[] = deductions
        .filter((d) => d.employeeId === emp.id)
        .map((d) => ({
          type: d.type as 'fixed' | 'percent',
          amount: toNumber(d.amount),
          reason: d.reason,
          appliesTo: d.appliesTo as 'gross' | 'regularOnly',
        }));

      const breakdown = calculatePayroll(
        employeeData,
        employeeTimesheets,
        employeeBonuses,
        employeeDeductions
      );

      // Create line item
      await prisma.payrollLineItem.create({
        data: {
          payrollRunId: params.id,
          employeeId: emp.id,
          regularHours: breakdown.regularHours,
          overtimeHours: breakdown.overtimeHours,
          holidayHours: breakdown.holidayHours,
          regularPay: breakdown.regularPay,
          overtimePay: breakdown.overtimePay,
          holidayPay: breakdown.holidayPay,
          bonusesTotal: breakdown.bonusesTotal,
          deductionsTotal: breakdown.deductionsTotal,
          grossPay: breakdown.grossPay,
          netPay: breakdown.netPay,
          breakdownJson: breakdown as unknown as any,
        },
      });

      grossTotal += breakdown.grossPay;
      deductionsTotal += breakdown.deductionsTotal;
      netTotal += breakdown.netPay;
    }

    // Update payroll run totals
    const updatedPayrollRun = await prisma.payrollRun.update({
      where: { id: params.id },
      data: {
        grossTotal,
        deductionsTotal,
        netTotal,
      },
      include: {
        payPeriod: true,
        lineItems: {
          include: { employee: true },
          orderBy: { employee: { fullName: 'asc' } },
        },
      },
    });

    return NextResponse.json(serializeData(updatedPayrollRun));
  } catch (error) {
    console.error('Calculate payroll error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
