export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData } from '@/lib/utils';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const department = searchParams.get('department');
    const payType = searchParams.get('payType');
    const status = searchParams.get('status');

    const where: any = {};
    if (department) where.department = department;
    if (payType) where.payType = payType;
    if (status) where.status = status;

    const employees = await prisma.employee.findMany({
      where,
      orderBy: { fullName: 'asc' },
    });

    return NextResponse.json(serializeData(employees));
  } catch (error) {
    console.error('Get employees error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      fullName,
      employeeCode,
      role,
      department,
      payType,
      hourlyRate,
      salaryPerPeriod,
      overtimeEligible,
      bankInfo,
      status,
    } = body ?? {};

    if (!fullName || !employeeCode || !role || !department || !payType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const existingEmployee = await prisma.employee.findUnique({
      where: { employeeCode },
    });

    if (existingEmployee) {
      return NextResponse.json({ error: 'Employee code already exists' }, { status: 400 });
    }

    const employee = await prisma.employee.create({
      data: {
        fullName,
        employeeCode,
        role,
        department,
        payType,
        hourlyRate: hourlyRate ?? null,
        salaryPerPeriod: salaryPerPeriod ?? null,
        overtimeEligible: overtimeEligible ?? true,
        bankInfo: bankInfo ?? null,
        status: status ?? 'active',
      },
    });

    return NextResponse.json(serializeData(employee));
  } catch (error) {
    console.error('Create employee error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
