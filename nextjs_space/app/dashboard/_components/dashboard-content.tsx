'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Users,
  Calendar,
  DollarSign,
  Clock,
  TrendingUp,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';

interface Stats {
  totalEmployees: number;
  activeEmployees: number;
  totalPayPeriods: number;
  draftPayPeriods: number;
  recentPayroll: {
    grossTotal: number;
    netTotal: number;
    employeeCount: number;
  } | null;
}

export function DashboardContent() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [employeesRes, payPeriodsRes, payrollRunsRes] = await Promise.all([
          fetch('/api/employees'),
          fetch('/api/pay-periods'),
          fetch('/api/payroll-runs'),
        ]);

        const employees = await employeesRes.json();
        const payPeriods = await payPeriodsRes.json();
        const payrollRuns = await payrollRunsRes.json();

        const activeEmployees = (employees ?? []).filter((e: any) => e?.status === 'active');
        const draftPayPeriods = (payPeriods ?? []).filter((p: any) => p?.status === 'draft');
        const recentRun = (payrollRuns ?? [])?.[0];

        setStats({
          totalEmployees: (employees ?? []).length,
          activeEmployees: activeEmployees.length,
          totalPayPeriods: (payPeriods ?? []).length,
          draftPayPeriods: draftPayPeriods.length,
          recentPayroll: recentRun ? {
            grossTotal: recentRun?.grossTotal ?? 0,
            netTotal: recentRun?.netTotal ?? 0,
            employeeCount: (recentRun?.lineItems ?? []).length,
          } : null,
        });
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  const statCards = [
    {
      title: 'Total Employees',
      value: stats?.totalEmployees ?? 0,
      subtext: `${stats?.activeEmployees ?? 0} active`,
      icon: Users,
      color: 'bg-blue-500',
      href: '/employees',
    },
    {
      title: 'Pay Periods',
      value: stats?.totalPayPeriods ?? 0,
      subtext: `${stats?.draftPayPeriods ?? 0} draft`,
      icon: Calendar,
      color: 'bg-green-500',
      href: '/pay-periods',
    },
    {
      title: 'Latest Gross Total',
      value: formatCurrency(stats?.recentPayroll?.grossTotal ?? 0),
      subtext: `${stats?.recentPayroll?.employeeCount ?? 0} employees`,
      icon: DollarSign,
      color: 'bg-purple-500',
      href: '/payroll',
    },
    {
      title: 'Latest Net Total',
      value: formatCurrency(stats?.recentPayroll?.netTotal ?? 0),
      subtext: 'After deductions',
      icon: TrendingUp,
      color: 'bg-orange-500',
      href: '/reports',
    },
  ];

  const quickActions = [
    { label: 'Add Employee', href: '/employees', icon: Users },
    { label: 'Enter Timesheets', href: '/timesheets', icon: Clock },
    { label: 'Run Payroll', href: '/payroll', icon: DollarSign },
    { label: 'View Reports', href: '/reports', icon: FileText },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Welcome to your payroll management system</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link href={stat.href}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                        <p className="text-2xl font-bold mt-2">{stat.value}</p>
                        <p className="text-sm text-gray-500 mt-1">{stat.subtext}</p>
                      </div>
                      <div className={`p-3 rounded-lg ${stat.color}`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link key={action.label} href={action.href}>
                  <Button
                    variant="outline"
                    className="w-full h-24 flex flex-col items-center justify-center gap-2 hover:bg-blue-50 hover:border-blue-300"
                  >
                    <Icon className="h-6 w-6 text-blue-600" />
                    <span className="text-sm font-medium">{action.label}</span>
                  </Button>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Getting Started */}
      <Card className="bg-gradient-to-r from-blue-50 to-green-50">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Getting Started</h3>
              <p className="text-gray-600 mt-1">
                Set up employees, create pay periods, enter timesheets, and run payroll.
              </p>
            </div>
            <Link href="/employees">
              <Button className="flex items-center gap-2">
                Start Setup <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
