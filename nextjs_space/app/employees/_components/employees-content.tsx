'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Employee {
  id: string;
  fullName: string;
  employeeCode: string;
  role: string;
  department: string;
  payType: 'hourly' | 'salary';
  hourlyRate: number | null;
  salaryPerPeriod: number | null;
  overtimeEligible: boolean;
  bankInfo: string | null;
  status: 'active' | 'inactive';
}

const DEPARTMENTS = ['Engineering', 'Design', 'Management', 'HR', 'Marketing', 'Finance'];

export function EmployeesContent() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterPayType, setFilterPayType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [formData, setFormData] = useState({
    fullName: '',
    employeeCode: '',
    role: '',
    department: '',
    payType: 'hourly' as 'hourly' | 'salary',
    hourlyRate: '',
    salaryPerPeriod: '',
    overtimeEligible: true,
    bankInfo: '',
    status: 'active' as 'active' | 'inactive',
  });

  useEffect(() => {
    fetchEmployees();
  }, [filterDepartment, filterPayType, filterStatus]);

  async function fetchEmployees() {
    try {
      const params = new URLSearchParams();
      if (filterDepartment) params.append('department', filterDepartment);
      if (filterPayType) params.append('payType', filterPayType);
      if (filterStatus) params.append('status', filterStatus);

      const res = await fetch(`/api/employees?${params.toString()}`);
      const data = await res.json();
      setEmployees(data ?? []);
    } catch (error) {
      console.error('Failed to fetch employees:', error);
      toast.error('Failed to load employees');
    } finally {
      setLoading(false);
    }
  }

  const filteredEmployees = (employees ?? []).filter((emp) =>
    emp?.fullName?.toLowerCase()?.includes(searchTerm.toLowerCase()) ||
    emp?.employeeCode?.toLowerCase()?.includes(searchTerm.toLowerCase())
  );

  function openCreateModal() {
    setEditingEmployee(null);
    setFormData({
      fullName: '',
      employeeCode: '',
      role: '',
      department: '',
      payType: 'hourly',
      hourlyRate: '',
      salaryPerPeriod: '',
      overtimeEligible: true,
      bankInfo: '',
      status: 'active',
    });
    setIsModalOpen(true);
  }

  function openEditModal(employee: Employee) {
    setEditingEmployee(employee);
    setFormData({
      fullName: employee.fullName,
      employeeCode: employee.employeeCode,
      role: employee.role,
      department: employee.department,
      payType: employee.payType,
      hourlyRate: employee.hourlyRate?.toString() ?? '',
      salaryPerPeriod: employee.salaryPerPeriod?.toString() ?? '',
      overtimeEligible: employee.overtimeEligible,
      bankInfo: employee.bankInfo ?? '',
      status: employee.status,
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const payload = {
      ...formData,
      hourlyRate: formData.hourlyRate ? Number(formData.hourlyRate) : null,
      salaryPerPeriod: formData.salaryPerPeriod ? Number(formData.salaryPerPeriod) : null,
    };

    try {
      const url = editingEmployee
        ? `/api/employees/${editingEmployee.id}`
        : '/api/employees';
      const method = editingEmployee ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data?.error ?? 'Failed to save employee');
      }

      toast.success(editingEmployee ? 'Employee updated' : 'Employee created');
      setIsModalOpen(false);
      fetchEmployees();
    } catch (error: any) {
      toast.error(error?.message ?? 'Failed to save employee');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this employee?')) return;

    try {
      const res = await fetch(`/api/employees/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast.success('Employee deleted');
      fetchEmployees();
    } catch (error) {
      toast.error('Failed to delete employee');
    }
  }

  async function toggleStatus(employee: Employee) {
    const newStatus = employee.status === 'active' ? 'inactive' : 'active';
    try {
      const res = await fetch(`/api/employees/${employee.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...employee, status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      toast.success(`Employee ${newStatus === 'active' ? 'activated' : 'deactivated'}`);
      fetchEmployees();
    } catch (error) {
      toast.error('Failed to update status');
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
            <Users className="h-8 w-8 text-blue-600" />
            Employees
          </h1>
          <p className="text-gray-600 mt-1">Manage employee records and pay information</p>
        </div>
        <Button onClick={openCreateModal} className="flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add Employee
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by name or code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className="w-40"
            >
              <option value="">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </Select>
            <Select
              value={filterPayType}
              onChange={(e) => setFilterPayType(e.target.value)}
              className="w-32"
            >
              <option value="">All Types</option>
              <option value="hourly">Hourly</option>
              <option value="salary">Salary</option>
            </Select>
            <Select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-32"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Employees Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Pay Type</TableHead>
                <TableHead>Rate</TableHead>
                <TableHead>OT Eligible</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                    No employees found
                  </TableCell>
                </TableRow>
              ) : (
                filteredEmployees.map((employee, index) => (
                  <motion.tr
                    key={employee.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="border-b hover:bg-gray-50"
                  >
                    <TableCell>
                      <div>
                        <p className="font-medium">{employee.fullName}</p>
                        <p className="text-sm text-gray-500">{employee.employeeCode} • {employee.role}</p>
                      </div>
                    </TableCell>
                    <TableCell>{employee.department}</TableCell>
                    <TableCell>
                      <Badge variant={employee.payType === 'hourly' ? 'default' : 'secondary'}>
                        {employee.payType}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {employee.payType === 'hourly'
                        ? `${formatCurrency(employee.hourlyRate ?? 0)}/hr`
                        : `${formatCurrency(employee.salaryPerPeriod ?? 0)}/wk`}
                    </TableCell>
                    <TableCell>
                      {employee.overtimeEligible ? (
                        <Badge variant="success">Yes</Badge>
                      ) : (
                        <Badge variant="secondary">No</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={employee.status === 'active' ? 'success' : 'destructive'}>
                        {employee.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleStatus(employee)}
                          title={employee.status === 'active' ? 'Deactivate' : 'Activate'}
                        >
                          {employee.status === 'active' ? (
                            <UserX className="h-4 w-4 text-orange-600" />
                          ) : (
                            <UserCheck className="h-4 w-4 text-green-600" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(employee)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(employee.id)}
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

      {/* Employee Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEmployee ? 'Edit Employee' : 'Add Employee'}
        className="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <Input
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Employee Code *</label>
              <Input
                value={formData.employeeCode}
                onChange={(e) => setFormData({ ...formData, employeeCode: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
              <Input
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Department *</label>
              <Select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                required
              >
                <option value="">Select department</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pay Type *</label>
              <Select
                value={formData.payType}
                onChange={(e) => setFormData({ ...formData, payType: e.target.value as 'hourly' | 'salary' })}
                required
              >
                <option value="hourly">Hourly</option>
                <option value="salary">Salary</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {formData.payType === 'hourly' ? 'Hourly Rate ($)' : 'Salary Per Period ($)'}
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={formData.payType === 'hourly' ? formData.hourlyRate : formData.salaryPerPeriod}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    [formData.payType === 'hourly' ? 'hourlyRate' : 'salaryPerPeriod']: e.target.value,
                  })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <Select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="overtimeEligible"
                checked={formData.overtimeEligible}
                onChange={(e) => setFormData({ ...formData, overtimeEligible: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="overtimeEligible" className="text-sm font-medium text-gray-700">
                Overtime Eligible
              </label>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bank Info</label>
            <Input
              value={formData.bankInfo}
              onChange={(e) => setFormData({ ...formData, bankInfo: e.target.value })}
              placeholder="Bank account details (optional)"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editingEmployee ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
