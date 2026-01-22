'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Users, DollarSign, TrendingDown, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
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

interface PayrollRun {
  id: string;
  payPeriodId: string;
  createdAt: string;
  status: 'draft' | 'reviewed' | 'finalized';
  grossTotal: number;
  deductionsTotal: number;
  netTotal: number;
  payPeriod?: {
    id: string;
    name: string;
  };
  lineItems?: any[];
}

export function ReportsContent() {
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>([]);
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPayrollRuns();
  }, []);

  async function fetchPayrollRuns() {
    try {
      const res = await fetch('/api/payroll-runs');
      const data = await res.json();
      setPayrollRuns(data ?? []);

      if ((data ?? []).length > 0) {
        setSelectedRun(data[0]);
      }
    } catch (error) {
      console.error('Failed to fetch payroll runs:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadFullRun(runId: string) {
    try {
      const res = await fetch(`/api/payroll-runs/${runId}`);
      const data = await res.json();
      setSelectedRun(data);
    } catch (error) {
      console.error('Failed to load payroll run:', error);
    }
  }

  function exportCSV(format: 'lineItems' | 'summary') {
    if (!selectedRun) {
      toast.error('Please select a payroll run');
      return;
    }

    const url = `/api/reports/export?payrollRunId=${selectedRun.id}&format=${format}`;
    const link = document.createElement('a');
    link.href = url;
    link.download = `payroll-${format}-${selectedRun?.payPeriod?.name?.replace(/\s+/g, '-') ?? 'export'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Export started');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <FileText className="h-8 w-8 text-blue-600" />
            Reports
          </h1>
          <p className="text-gray-600 mt-1">View payroll summaries and export data</p>
        </div>
      </div>

      {/* Payroll Run Selector */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[300px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Payroll Run</label>
              <Select
                value={selectedRun?.id ?? ''}
                onChange={(e) => {
                  const run = payrollRuns.find((r) => r?.id === e.target.value);
                  if (run) {
                    loadFullRun(run.id);
                  }
                }}
              >
                <option value="">Select a payroll run</option>
                {(payrollRuns ?? []).map((run) => (
                  <option key={run.id} value={run.id}>
                    {run?.payPeriod?.name ?? 'Unknown'} - {run?.status ?? 'draft'}
                  </option>
                ))}
              </Select>
            </div>
            <div className="pt-6 flex gap-2">
              <Button
                onClick={() => exportCSV('lineItems')}
                variant="outline"
                disabled={!selectedRun}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" /> Export Details
              </Button>
              <Button
                onClick={() => exportCSV('summary')}
                disabled={!selectedRun}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" /> Export Summary
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedRun && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Employees</p>
                      <p className="text-3xl font-bold mt-2">
                        {(selectedRun?.lineItems ?? []).length}
                      </p>
                    </div>
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <Users className="h-5 w-5 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Gross Total</p>
                      <p className="text-3xl font-bold mt-2 text-green-600">
                        {formatCurrency(selectedRun?.grossTotal ?? 0)}
                      </p>
                    </div>
                    <div className="p-3 bg-green-100 rounded-lg">
                      <TrendingUp className="h-5 w-5 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Deductions</p>
                      <p className="text-3xl font-bold mt-2 text-red-600">
                        {formatCurrency(selectedRun?.deductionsTotal ?? 0)}
                      </p>
                    </div>
                    <div className="p-3 bg-red-100 rounded-lg">
                      <TrendingDown className="h-5 w-5 text-red-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Net Total</p>
                      <p className="text-3xl font-bold mt-2 text-blue-600">
                        {formatCurrency(selectedRun?.netTotal ?? 0)}
                      </p>
                    </div>
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <DollarSign className="h-5 w-5 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Detailed Report Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Payroll Details - {selectedRun?.payPeriod?.name ?? ''}</span>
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
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="text-right">Regular</TableHead>
                    <TableHead className="text-right">Overtime</TableHead>
                    <TableHead className="text-right">Holiday</TableHead>
                    <TableHead className="text-right">Bonuses</TableHead>
                    <TableHead className="text-right">Deductions</TableHead>
                    <TableHead className="text-right">Gross</TableHead>
                    <TableHead className="text-right">Net</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(selectedRun?.lineItems ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8 text-gray-500">
                        No payroll data available
                      </TableCell>
                    </TableRow>
                  ) : (
                    (selectedRun?.lineItems ?? []).map((item, index) => (
                      <motion.tr
                        key={item?.id ?? index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.02 }}
                        className="border-b hover:bg-gray-50"
                      >
                        <TableCell>
                          <div>
                            <p className="font-medium">{item?.employee?.fullName ?? ''}</p>
                            <p className="text-sm text-gray-500">{item?.employee?.employeeCode ?? ''}</p>
                          </div>
                        </TableCell>
                        <TableCell>{item?.employee?.department ?? ''}</TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(item?.regularPay ?? 0)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(item?.overtimePay ?? 0)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(item?.holidayPay ?? 0)}
                        </TableCell>
                        <TableCell className="text-right text-green-600">
                          +{formatCurrency(item?.bonusesTotal ?? 0)}
                        </TableCell>
                        <TableCell className="text-right text-red-600">
                          -{formatCurrency(item?.deductionsTotal ?? 0)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(item?.grossPay ?? 0)}
                        </TableCell>
                        <TableCell className="text-right font-bold text-blue-600">
                          {formatCurrency(item?.netPay ?? 0)}
                        </TableCell>
                      </motion.tr>
                    ))
                  )}
                  {(selectedRun?.lineItems ?? []).length > 0 && (
                    <TableRow className="bg-gray-100 font-bold">
                      <TableCell colSpan={7} className="text-right">
                        Totals:
                      </TableCell>
                      <TableCell className="text-right text-green-700">
                        {formatCurrency(selectedRun?.grossTotal ?? 0)}
                      </TableCell>
                      <TableCell className="text-right text-blue-700">
                        {formatCurrency(selectedRun?.netTotal ?? 0)}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {!selectedRun && (payrollRuns ?? []).length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No payroll runs available yet.</p>
            <p className="text-sm text-gray-400 mt-1">
              Create a payroll run from the Payroll page to see reports.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
