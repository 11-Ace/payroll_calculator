export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData } from '@/lib/utils';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const employee = await prisma.employee.findUnique({
      where: { id: params.id },
    });

    if (!employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }

    return NextResponse.json(serializeData(employee));
  } catch (error) {
    console.error('Get employee error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const employee = await prisma.employee.update({
      where: { id: params.id },
      data: {
        fullName,
        employeeCode,
        role,
        department,
        payType,
        hourlyRate: hourlyRate ?? null,
        salaryPerPeriod: salaryPerPeriod ?? null,
        overtimeEligible,
        bankInfo,
        status,
      },
    });

    return NextResponse.json(serializeData(employee));
  } catch (error) {
    console.error('Update employee error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.employee.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete employee error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
