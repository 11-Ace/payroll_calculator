'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  DollarSign,
  Calculator,
  Play,
  Eye,
  CheckCircle,
  AlertTriangle,
  Plus,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';

interface PayPeriod {
  id: string;
  name: string;
  status: 'draft' | 'finalized';
}

interface PayrollLineItem {
  id: string;
  employeeId: string;
  regularHours: number;
  overtimeHours: number;
  holidayHours: number;
  regularPay: number;
  overtimePay: number;
  holidayPay: number;
  bonusesTotal: number;
  deductionsTotal: number;
  grossPay: number;
  netPay: number;
  breakdownJson: any;
  employee?: {
    id: string;
    fullName: string;
    employeeCode: string;
    department: string;
    payType: string;
  };
}

interface PayrollRun {
  id: string;
  payPeriodId: string;
  createdAt: string;
  status: 'draft' | 'reviewed' | 'finalized';
  grossTotal: number;
  deductionsTotal: number;
  netTotal: number;
  payPeriod?: PayPeriod;
  lineItems?: PayrollLineItem[];
}

export function PayrollContent() {
  const [payPeriods, setPayPeriods] = useState<PayPeriod[]>([]);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>([]);
  const [selectedPayPeriod, setSelectedPayPeriod] = useState('');
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<PayrollLineItem | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [payPeriodsRes, payrollRunsRes] = await Promise.all([
        fetch('/api/pay-periods'),
        fetch('/api/payroll-runs'),
      ]);

      const payPeriodsData = await payPeriodsRes.json();
      const payrollRunsData = await payrollRunsRes.json();

      setPayPeriods(payPeriodsData ?? []);
      setPayrollRuns(payrollRunsData ?? []);

      if ((payrollRunsData ?? []).length > 0) {
        const latestRun = payrollRunsData[0];
        setSelectedRun(latestRun);
        setSelectedPayPeriod(latestRun?.payPeriodId ?? '');
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function createPayrollRun() {
    if (!selectedPayPeriod) {
      toast.error('Please select a pay period');
      return;
    }

    try {
      const res = await fetch('/api/payroll-runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payPeriodId: selectedPayPeriod }),
      });

      if (!res.ok) throw new Error('Failed to create payroll run');

      const newRun = await res.json();
      toast.success('Payroll run created');
      setSelectedRun(newRun);
      fetchData();
    } catch (error) {
      toast.error('Failed to create payroll run');
    }
  }

  async function calculatePayroll() {
    if (!selectedRun) return;

    setCalculating(true);
    try {
      const res = await fetch(`/api/payroll-runs/${selectedRun.id}/calculate`, {
        method: 'POST',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data?.error ?? 'Calculation failed');
      }

      const updatedRun = await res.json();
      setSelectedRun(updatedRun);
      toast.success('Payroll calculated successfully');
      fetchData();
    } catch (error: any) {
      toast.error(error?.message ?? 'Failed to calculate payroll');
    } finally {
      setCalculating(false);
    }
  }

  async function updateStatus(newStatus: 'draft' | 'reviewed' | 'finalized') {
    if (!selectedRun) return;

    try {
      const res = await fetch(`/api/payroll-runs/${selectedRun.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error('Failed to update status');

      const updatedRun = await res.json();
      setSelectedRun(updatedRun);
      toast.success(`Status updated to ${newStatus}`);
      fetchData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  }

  function showEmployeeDetail(item: PayrollLineItem) {
    setSelectedEmployee(item);
    setDetailModalOpen(true);
  }

  const runsForPeriod = (payrollRuns ?? []).filter((r) => r?.payPeriodId === selectedPayPeriod);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <DollarSign className="h-8 w-8 text-blue-600" />
          Payroll
        </h1>
        <p className="text-gray-600 mt-1">Calculate and manage payroll runs</p>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Pay Period</label>
              <Select
                value={selectedPayPeriod}
                onChange={(e) => {
                  setSelectedPayPeriod(e.target.value);
                  const run = payrollRuns.find((r) => r?.payPeriodId === e.target.value);
                  setSelectedRun(run ?? null);
                }}
              >
                <option value="">Select pay period</option>
                {(payPeriods ?? []).map((pp) => (
                  <option key={pp.id} value={pp.id}>
                    {pp?.name ?? ''} ({pp?.status ?? ''})
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Payroll Run</label>
              <Select
                value={selectedRun?.id ?? ''}
                onChange={(e) => {
                  const run = payrollRuns.find((r) => r?.id === e.target.value);
                  setSelectedRun(run ?? null);
                }}
              >
                <option value="">Select run</option>
                {runsForPeriod.map((run) => (
                  <option key={run.id} value={run.id}>
                    Run #{run.id?.slice(-6)} - {run?.status ?? 'draft'}
                  </option>
                ))}
              </Select>
            </div>
            <div className="pt-6">
              <Button onClick={createPayrollRun} variant="outline" className="flex items-center gap-2">
                <Plus className="h-4 w-4" /> New Run
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedRun && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-gray-500">Employees</p>
                <p className="text-2xl font-bold">{(selectedRun?.lineItems ?? []).length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-gray-500">Gross Total</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(selectedRun?.grossTotal ?? 0)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-gray-500">Deductions</p>
                <p className="text-2xl font-bold text-red-600">
                  {formatCurrency(selectedRun?.deductionsTotal ?? 0)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-gray-500">Net Total</p>
                <p className="text-2xl font-bold text-blue-600">
                  {formatCurrency(selectedRun?.netTotal ?? 0)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Actions */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Status:</span>
                  <Badge
                    variant={
                      selectedRun?.status === 'finalized'
                        ? 'success'
                        : selectedRun?.status === 'reviewed'
                        ? 'default'
                        : 'warning'
                    }
                  >
                    {selectedRun?.status ?? 'draft'}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={calculatePayroll}
                    disabled={calculating || selectedRun?.status === 'finalized'}
                    className="flex items-center gap-2"
                  >
                    <Calculator className="h-4 w-4" />
                    {calculating ? 'Calculating...' : 'Calculate Payroll'}
                  </Button>
                  {selectedRun?.status === 'draft' && (
                    <Button
                      onClick={() => updateStatus('reviewed')}
                      variant="outline"
                      className="flex items-center gap-2"
                    >
                      <Eye className="h-4 w-4" /> Mark Reviewed
                    </Button>
                  )}
                  {selectedRun?.status === 'reviewed' && (
                    <Button
                      onClick={() => updateStatus('finalized')}
                      variant="success"
                      className="flex items-center gap-2"
                    >
                      <CheckCircle className="h-4 w-4" /> Finalize
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Line Items Table */}
          <Card>
            <CardHeader>
              <CardTitle>Payroll Details</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Employee</TableHead>
                    <TableHead className="text-right">Regular</TableHead>
                    <TableHead className="text-right">Overtime</TableHead>
                    <TableHead className="text-right">Holiday</TableHead>
                    <TableHead className="text-right">Gross Pay</TableHead>
                    <TableHead className="text-right">Deductions</TableHead>
                    <TableHead className="text-right">Net Pay</TableHead>
                    <TableHead>Flags</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(selectedRun?.lineItems ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8 text-gray-500">
                        No payroll data. Click &quot;Calculate Payroll&quot; to generate.
                      </TableCell>
                    </TableRow>
                  ) : (
                    (selectedRun?.lineItems ?? []).map((item, index) => {
                      const breakdown = item?.breakdownJson ?? {};
                      const hasWarnings = (breakdown?.warnings ?? []).length > 0;
                      const hasErrors = (breakdown?.errors ?? []).length > 0;

                      return (
                        <motion.tr
                          key={item.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.02 }}
                          className="border-b hover:bg-gray-50"
                        >
                          <TableCell>
                            <div>
                              <p className="font-medium">{item?.employee?.fullName ?? ''}</p>
                              <p className="text-sm text-gray-500">
                                {item?.employee?.employeeCode ?? ''} • {item?.employee?.department ?? ''}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div>
                              <p>{item?.regularHours ?? 0}h</p>
                              <p className="text-sm text-gray-500">
                                {formatCurrency(item?.regularPay ?? 0)}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div>
                              <p>{item?.overtimeHours ?? 0}h</p>
                              <p className="text-sm text-gray-500">
                                {formatCurrency(item?.overtimePay ?? 0)}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div>
                              <p>{item?.holidayHours ?? 0}h</p>
                              <p className="text-sm text-gray-500">
                                {formatCurrency(item?.holidayPay ?? 0)}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-medium text-green-600">
                            {formatCurrency(item?.grossPay ?? 0)}
                          </TableCell>
                          <TableCell className="text-right font-medium text-red-600">
                            {formatCurrency(item?.deductionsTotal ?? 0)}
                          </TableCell>
                          <TableCell className="text-right font-bold text-blue-600">
                            {formatCurrency(item?.netPay ?? 0)}
                          </TableCell>
                          <TableCell>
                            {hasErrors && (
                              <Badge variant="destructive" className="mr-1">
                                Error
                              </Badge>
                            )}
                            {hasWarnings && (
                              <Badge variant="warning">
                                <AlertTriangle className="h-3 w-3 mr-1" />
                                Warning
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => showEmployeeDetail(item)}
                            >
                              Details
                            </Button>
                          </TableCell>
                        </motion.tr>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {/* Employee Detail Modal */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={`Payroll Breakdown - ${selectedEmployee?.employee?.fullName ?? ''}`}
        className="max-w-2xl"
      >
        {selectedEmployee && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-500">Regular Hours</p>
                <p className="font-semibold">{selectedEmployee?.regularHours ?? 0}h</p>
                <p className="text-sm text-gray-500">
                  {formatCurrency(selectedEmployee?.regularPay ?? 0)}
                </p>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-500">Overtime Hours</p>
                <p className="font-semibold">{selectedEmployee?.overtimeHours ?? 0}h</p>
                <p className="text-sm text-gray-500">
                  {formatCurrency(selectedEmployee?.overtimePay ?? 0)}
                </p>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-500">Holiday Hours</p>
                <p className="font-semibold">{selectedEmployee?.holidayHours ?? 0}h</p>
                <p className="text-sm text-gray-500">
                  {formatCurrency(selectedEmployee?.holidayPay ?? 0)}
                </p>
              </div>
            </div>

            {/* Bonuses */}
            {(selectedEmployee?.breakdownJson?.bonuses ?? []).length > 0 && (
              <div>
                <h4 className="font-medium text-green-700 mb-2">Bonuses</h4>
                <ul className="space-y-1">
                  {(selectedEmployee?.breakdownJson?.bonuses ?? []).map((b: any, i: number) => (
                    <li key={i} className="flex justify-between text-sm">
                      <span>{b?.reason ?? ''}</span>
                      <span className="text-green-600">+{formatCurrency(b?.amount ?? 0)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Deductions */}
            {(selectedEmployee?.breakdownJson?.deductions ?? []).length > 0 && (
              <div>
                <h4 className="font-medium text-red-700 mb-2">Deductions</h4>
                <ul className="space-y-1">
                  {(selectedEmployee?.breakdownJson?.deductions ?? []).map((d: any, i: number) => (
                    <li key={i} className="flex justify-between text-sm">
                      <span>{d?.reason ?? ''}</span>
                      <span className="text-red-600">-{formatCurrency(d?.amount ?? 0)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Summary */}
            <div className="border-t pt-4">
              <div className="flex justify-between text-lg">
                <span>Gross Pay</span>
                <span className="font-semibold text-green-600">
                  {formatCurrency(selectedEmployee?.grossPay ?? 0)}
                </span>
              </div>
              <div className="flex justify-between text-lg">
                <span>Total Deductions</span>
                <span className="font-semibold text-red-600">
                  -{formatCurrency(selectedEmployee?.deductionsTotal ?? 0)}
                </span>
              </div>
              <div className="flex justify-between text-xl font-bold mt-2 pt-2 border-t">
                <span>Net Pay</span>
                <span className="text-blue-600">
                  {formatCurrency(selectedEmployee?.netPay ?? 0)}
                </span>
              </div>
            </div>

            {/* Warnings/Errors */}
            {((selectedEmployee?.breakdownJson?.warnings ?? []).length > 0 ||
              (selectedEmployee?.breakdownJson?.errors ?? []).length > 0) && (
              <div className="bg-yellow-50 p-3 rounded-lg">
                <h4 className="font-medium text-yellow-800 mb-2">Notes</h4>
                <ul className="text-sm space-y-1">
                  {(selectedEmployee?.breakdownJson?.errors ?? []).map((e: string, i: number) => (
                    <li key={`e-${i}`} className="text-red-600">
                      • {e}
                    </li>
                  ))}
                  {(selectedEmployee?.breakdownJson?.warnings ?? []).map((w: string, i: number) => (
                    <li key={`w-${i}`} className="text-yellow-700">
                      • {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
