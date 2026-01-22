'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Calendar, Lock, Unlock, Trash2, Clock, DollarSign } from 'lucide-react';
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
import { formatDate, formatDateForInput } from '@/lib/utils';
import toast from 'react-hot-toast';

interface PayPeriod {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: 'draft' | 'finalized';
  _count?: {
    timesheetEntries: number;
    payrollRuns: number;
  };
}

export function PayPeriodsContent() {
  const [payPeriods, setPayPeriods] = useState<PayPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    fetchPayPeriods();
  }, []);

  async function fetchPayPeriods() {
    try {
      const res = await fetch('/api/pay-periods');
      const data = await res.json();
      setPayPeriods(data ?? []);
    } catch (error) {
      console.error('Failed to fetch pay periods:', error);
      toast.error('Failed to load pay periods');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    try {
      const res = await fetch('/api/pay-periods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data?.error ?? 'Failed to create pay period');
      }

      toast.success('Pay period created');
      setIsModalOpen(false);
      setFormData({ name: '', startDate: '', endDate: '' });
      fetchPayPeriods();
    } catch (error: any) {
      toast.error(error?.message ?? 'Failed to create pay period');
    }
  }

  async function toggleStatus(period: PayPeriod) {
    const newStatus = period.status === 'draft' ? 'finalized' : 'draft';
    
    if (newStatus === 'finalized') {
      if (!confirm('Finalizing this pay period will lock all timesheets. Continue?')) {
        return;
      }
    }

    try {
      const res = await fetch(`/api/pay-periods/${period.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error('Failed to update status');
      toast.success(`Pay period ${newStatus}`);
      fetchPayPeriods();
    } catch (error) {
      toast.error('Failed to update status');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this pay period?')) return;

    try {
      const res = await fetch(`/api/pay-periods/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast.success('Pay period deleted');
      fetchPayPeriods();
    } catch (error) {
      toast.error('Failed to delete pay period');
    }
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
            <Calendar className="h-8 w-8 text-blue-600" />
            Pay Periods
          </h1>
          <p className="text-gray-600 mt-1">Manage weekly pay periods for payroll processing</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" /> Create Pay Period
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Pay Period</TableHead>
                <TableHead>Date Range</TableHead>
                <TableHead>Timesheets</TableHead>
                <TableHead>Payroll Runs</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(payPeriods ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    No pay periods found. Create your first pay period.
                  </TableCell>
                </TableRow>
              ) : (
                (payPeriods ?? []).map((period, index) => (
                  <motion.tr
                    key={period.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="border-b hover:bg-gray-50"
                  >
                    <TableCell className="font-medium">{period?.name ?? ''}</TableCell>
                    <TableCell>
                      {formatDate(period?.startDate)} - {formatDate(period?.endDate)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4 text-gray-400" />
                        {period?._count?.timesheetEntries ?? 0} entries
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-4 w-4 text-gray-400" />
                        {period?._count?.payrollRuns ?? 0} runs
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={period?.status === 'draft' ? 'warning' : 'success'}>
                        {period?.status === 'draft' ? 'Draft' : 'Finalized'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleStatus(period)}
                          title={period?.status === 'draft' ? 'Finalize' : 'Unlock'}
                        >
                          {period?.status === 'draft' ? (
                            <Lock className="h-4 w-4 text-orange-600" />
                          ) : (
                            <Unlock className="h-4 w-4 text-green-600" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(period.id)}
                          disabled={period?.status === 'finalized'}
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

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Pay Period"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <Input
              placeholder="e.g., Week 3 - Jan 2026"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
              <Input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date *</label>
              <Input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
