export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { serializeData } from '@/lib/utils';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const payrollRun = await prisma.payrollRun.findUnique({
      where: { id: params.id },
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

    return NextResponse.json(serializeData(payrollRun));
  } catch (error) {
    console.error('Get payroll run error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { status } = body ?? {};

    // Get existing payroll run
    const existing = await prisma.payrollRun.findUnique({
      where: { id: params.id },
      include: { payPeriod: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Payroll run not found' }, { status: 404 });
    }

    // Check if pay period is finalized
    if (existing.payPeriod.status === 'finalized' && existing.status === 'finalized') {
      return NextResponse.json(
        { error: 'Cannot modify finalized payroll run' },
        { status: 400 }
      );
    }

    const payrollRun = await prisma.payrollRun.update({
      where: { id: params.id },
      data: { status },
      include: {
        payPeriod: true,
        lineItems: {
          include: { employee: true },
        },
      },
    });

    return NextResponse.json(serializeData(payrollRun));
  } catch (error) {
    console.error('Update payroll run error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check if payroll run is finalized
    const existing = await prisma.payrollRun.findUnique({
      where: { id: params.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Payroll run not found' }, { status: 404 });
    }

    if (existing.status === 'finalized') {
      return NextResponse.json(
        { error: 'Cannot delete finalized payroll run' },
        { status: 400 }
      );
    }

    await prisma.payrollRun.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete payroll run error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
