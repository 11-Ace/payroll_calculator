'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Clock, Upload, Trash2, Edit, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Employee {
  id: string;
  fullName: string;
  employeeCode: string;
}

interface PayPeriod {
  id: string;
  name: string;
  status: 'draft' | 'finalized';
}

interface Timesheet {
  id: string;
  employeeId: string;
  payPeriodId: string;
  date: string;
  hoursWorked: number;
  workType: 'regular' | 'overtime' | 'holiday';
  note: string | null;
  employee?: Employee;
  payPeriod?: PayPeriod;
}

export function TimesheetsContent() {
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payPeriods, setPayPeriods] = useState<PayPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingTimesheet, setEditingTimesheet] = useState<Timesheet | null>(null);
  const [filterPayPeriod, setFilterPayPeriod] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');

  const [formData, setFormData] = useState({
    employeeId: '',
    payPeriodId: '',
    date: '',
    hoursWorked: '',
    workType: 'regular' as 'regular' | 'overtime' | 'holiday',
    note: '',
  });

  const [importData, setImportData] = useState({
    payPeriodId: '',
    csvContent: '',
  });

  useEffect(() => {
    fetchData();
  }, [filterPayPeriod, filterEmployee]);

  async function fetchData() {
    try {
      const [employeesRes, payPeriodsRes] = await Promise.all([
        fetch('/api/employees?status=active'),
        fetch('/api/pay-periods'),
      ]);

      const employeesData = await employeesRes.json();
      const payPeriodsData = await payPeriodsRes.json();

      setEmployees(employeesData ?? []);
      setPayPeriods(payPeriodsData ?? []);

      await fetchTimesheets();
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchTimesheets() {
    const params = new URLSearchParams();
    if (filterPayPeriod) params.append('payPeriodId', filterPayPeriod);
    if (filterEmployee) params.append('employeeId', filterEmployee);

    const res = await fetch(`/api/timesheets?${params.toString()}`);
    const data = await res.json();
    setTimesheets(data ?? []);
  }

  function openCreateModal() {
    setEditingTimesheet(null);
    setFormData({
      employeeId: '',
      payPeriodId: filterPayPeriod || '',
      date: '',
      hoursWorked: '',
      workType: 'regular',
      note: '',
    });
    setIsModalOpen(true);
  }

  function openEditModal(timesheet: Timesheet) {
    setEditingTimesheet(timesheet);
    setFormData({
      employeeId: timesheet.employeeId,
      payPeriodId: timesheet.payPeriodId,
      date: timesheet.date?.split('T')?.[0] ?? '',
      hoursWorked: timesheet.hoursWorked?.toString() ?? '',
      workType: timesheet.workType,
      note: timesheet.note ?? '',
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const payload = {
      ...formData,
      hoursWorked: Number(formData.hoursWorked),
    };

    try {
      const url = editingTimesheet
        ? `/api/timesheets/${editingTimesheet.id}`
        : '/api/timesheets';
      const method = editingTimesheet ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        const errors = data?.errors ?? [data?.error ?? 'Failed to save'];
        throw new Error(errors.join(', '));
      }

      toast.success(editingTimesheet ? 'Timesheet updated' : 'Timesheet created');
      setIsModalOpen(false);
      fetchTimesheets();
    } catch (error: any) {
      toast.error(error?.message ?? 'Failed to save timesheet');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this timesheet entry?')) return;

    try {
      const res = await fetch(`/api/timesheets/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Failed to delete');
      toast.success('Timesheet deleted');
      fetchTimesheets();
    } catch (error: any) {
      toast.error(error?.message ?? 'Failed to delete timesheet');
    }
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();

    const lines = importData.csvContent.trim().split('\n');
    const entries = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i]?.trim();
      if (!line) continue;

      const parts = line.split(',');
      entries.push({
        employeeCode: parts?.[0]?.trim() ?? '',
        date: parts?.[1]?.trim() ?? '',
        hoursWorked: Number(parts?.[2]?.trim() ?? 0),
        workType: (parts?.[3]?.trim() ?? 'regular') as 'regular' | 'overtime' | 'holiday',
        note: parts?.[4]?.trim() ?? '',
      });
    }

    try {
      const res = await fetch('/api/timesheets/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payPeriodId: importData.payPeriodId,
          entries,
        }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data?.error ?? 'Import failed');

      if ((data?.errors ?? []).length > 0) {
        toast.error(`Imported ${data?.imported ?? 0} entries with ${data?.errors?.length ?? 0} errors`);
      } else {
        toast.success(`Successfully imported ${data?.imported ?? 0} entries`);
      }

      setIsImportModalOpen(false);
      setImportData({ payPeriodId: '', csvContent: '' });
      fetchTimesheets();
    } catch (error: any) {
      toast.error(error?.message ?? 'Import failed');
    }
  }

  const selectedPayPeriod = payPeriods.find((p) => p.id === filterPayPeriod);
  const isFinalized = selectedPayPeriod?.status === 'finalized';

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
            <Clock className="h-8 w-8 text-blue-600" />
            Timesheets
          </h1>
          <p className="text-gray-600 mt-1">Track employee hours and work types</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-2"
          >
            <Upload className="h-4 w-4" /> Import CSV
          </Button>
          <Button onClick={openCreateModal} className="flex items-center gap-2">
            <Plus className="h-4 w-4" /> Add Entry
          </Button>
        </div>
      </div>

      {isFinalized && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-yellow-600" />
          <span className="text-yellow-800">
            This pay period is finalized. Timesheets cannot be modified.
          </span>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <Select
              value={filterPayPeriod}
              onChange={(e) => setFilterPayPeriod(e.target.value)}
              className="w-64"
            >
              <option value="">All Pay Periods</option>
              {(payPeriods ?? []).map((pp) => (
                <option key={pp.id} value={pp.id}>
                  {pp?.name ?? ''} {pp?.status === 'finalized' ? '(Finalized)' : ''}
                </option>
              ))}
            </Select>
            <Select
              value={filterEmployee}
              onChange={(e) => setFilterEmployee(e.target.value)}
              className="w-48"
            >
              <option value="">All Employees</option>
              {(employees ?? []).map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp?.fullName ?? ''}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Timesheets Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Employee</TableHead>
                <TableHead>Pay Period</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(timesheets ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                    No timesheet entries found
                  </TableCell>
                </TableRow>
              ) : (
                (timesheets ?? []).map((ts, index) => (
                  <motion.tr
                    key={ts.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.02 }}
                    className="border-b hover:bg-gray-50"
                  >
                    <TableCell>
                      <div>
                        <p className="font-medium">{ts?.employee?.fullName ?? ''}</p>
                        <p className="text-sm text-gray-500">{ts?.employee?.employeeCode ?? ''}</p>
                      </div>
                    </TableCell>
                    <TableCell>{ts?.payPeriod?.name ?? ''}</TableCell>
                    <TableCell>{formatDate(ts?.date)}</TableCell>
                    <TableCell className="font-medium">{ts?.hoursWorked ?? 0}h</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          ts?.workType === 'overtime'
                            ? 'warning'
                            : ts?.workType === 'holiday'
                            ? 'success'
                            : 'secondary'
                        }
                      >
                        {ts?.workType ?? 'regular'}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {ts?.note ?? '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(ts)}
                          disabled={ts?.payPeriod?.status === 'finalized'}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(ts.id)}
                          disabled={ts?.payPeriod?.status === 'finalized'}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </motion.tr>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTimesheet ? 'Edit Timesheet Entry' : 'Add Timesheet Entry'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Employee *</label>
            <Select
              value={formData.employeeId}
              onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
              required
              disabled={!!editingTimesheet}
            >
              <option value="">Select employee</option>
              {(employees ?? []).map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp?.fullName ?? ''} ({emp?.employeeCode ?? ''})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pay Period *</label>
            <Select
              value={formData.payPeriodId}
              onChange={(e) => setFormData({ ...formData, payPeriodId: e.target.value })}
              required
              disabled={!!editingTimesheet}
            >
              <option value="">Select pay period</option>
              {(payPeriods ?? [])
                .filter((pp) => pp?.status === 'draft')
                .map((pp) => (
                  <option key={pp.id} value={pp.id}>
                    {pp?.name ?? ''}
                  </option>
                ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hours Worked *</label>
              <Input
                type="number"
                step="0.5"
                min="0"
                max="24"
                value={formData.hoursWorked}
                onChange={(e) => setFormData({ ...formData, hoursWorked: e.target.value })}
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Work Type *</label>
            <Select
              value={formData.workType}
              onChange={(e) =>
                setFormData({ ...formData, workType: e.target.value as 'regular' | 'overtime' | 'holiday' })
              }
            >
              <option value="regular">Regular</option>
              <option value="overtime">Overtime</option>
              <option value="holiday">Holiday</option>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
            <Input
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              placeholder="Optional note"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingTimesheet ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>

      {/* Import Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Import Timesheets from CSV"
        className="max-w-2xl"
      >
        <form onSubmit={handleImport} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pay Period *</label>
            <Select
              value={importData.payPeriodId}
              onChange={(e) => setImportData({ ...importData, payPeriodId: e.target.value })}
              required
            >
              <option value="">Select pay period</option>
              {(payPeriods ?? [])
                .filter((pp) => pp?.status === 'draft')
                .map((pp) => (
                  <option key={pp.id} value={pp.id}>
                    {pp?.name ?? ''}
                  </option>
                ))}
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">CSV Content *</label>
            <textarea
              className="w-full h-40 rounded-md border border-gray-300 p-3 text-sm font-mono"
              value={importData.csvContent}
              onChange={(e) => setImportData({ ...importData, csvContent: e.target.value })}
              placeholder={`employeeCode,date,hoursWorked,workType,note\nEMP001,2026-01-06,8,regular,\nEMP002,2026-01-06,10,overtime,extra work`}
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Format: employeeCode, date (YYYY-MM-DD), hoursWorked, workType (regular/overtime/holiday), note
            </p>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsImportModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Import</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
