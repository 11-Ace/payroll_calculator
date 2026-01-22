export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { toNumber } from '@/lib/utils';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const payrollRunId = searchParams.get('payrollRunId');
    const format = searchParams.get('format') ?? 'lineItems'; // 'lineItems' or 'summary'

    if (!payrollRunId) {
      return NextResponse.json({ error: 'Payroll run ID is required' }, { status: 400 });
    }

    const payrollRun = await prisma.payrollRun.findUnique({
      where: { id: payrollRunId },
      include: {
        payPeriod: true,
        lineItems: {
          include: { employee: true },
          orderBy: { employee: { fullName: 'asc' } },
        },
      },
    });

    if (!payrollRun) {
      return NextResponse.json({ error: 'Payroll run not found' }, { status: 404 });
    }

    let csv = '';

    if (format === 'summary') {
      // Summary CSV
      csv = 'Pay Period,Total Employees,Gross Total,Deductions Total,Net Total\n';
      csv += `"${payrollRun.payPeriod.name}",${payrollRun.lineItems.length},${toNumber(payrollRun.grossTotal)},${toNumber(payrollRun.deductionsTotal)},${toNumber(payrollRun.netTotal)}`;
    } else {
      // Line items CSV
      csv = 'Employee Name,Employee Code,Department,Pay Type,Regular Hours,Overtime Hours,Holiday Hours,Regular Pay,Overtime Pay,Holiday Pay,Bonuses,Deductions,Gross Pay,Net Pay\n';
      
      for (const item of payrollRun.lineItems ?? []) {
        const emp = item?.employee;
        csv += `"${emp?.fullName ?? ''}","${emp?.employeeCode ?? ''}","${emp?.department ?? ''}","${emp?.payType ?? ''}",${toNumber(item?.regularHours)},${toNumber(item?.overtimeHours)},${toNumber(item?.holidayHours)},${toNumber(item?.regularPay)},${toNumber(item?.overtimePay)},${toNumber(item?.holidayPay)},${toNumber(item?.bonusesTotal)},${toNumber(item?.deductionsTotal)},${toNumber(item?.grossPay)},${toNumber(item?.netPay)}\n`;
      }
    }

    const filename = format === 'summary' 
      ? `payroll-summary-${payrollRun.payPeriod.name.replace(/\s+/g, '-')}.csv`
      : `payroll-details-${payrollRun.payPeriod.name.replace(/\s+/g, '-')}.csv`;

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
