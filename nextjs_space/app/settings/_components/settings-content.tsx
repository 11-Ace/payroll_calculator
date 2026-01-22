'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, RefreshCw, AlertTriangle, Check, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import toast from 'react-hot-toast';

export function SettingsContent() {
  const [resetting, setResetting] = useState(false);

  async function handleResetDemo() {
    if (!confirm('This will delete ALL data and reset to demo data. Are you sure?')) {
      return;
    }

    setResetting(true);
    try {
      const res = await fetch('/api/reset-demo', { method: 'POST' });
      const data = await res.json();

      if (!res.ok) throw new Error(data?.error ?? 'Reset failed');

      toast.success('Demo data reset successfully!');
      // Refresh the page to show new data
      window.location.href = '/dashboard';
    } catch (error: any) {
      toast.error(error?.message ?? 'Failed to reset demo data');
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Settings className="h-8 w-8 text-blue-600" />
          Settings
        </h1>
        <p className="text-gray-600 mt-1">Manage application settings and demo data</p>
      </div>

      {/* Payroll Configuration Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-600" />
            Payroll Configuration
          </CardTitle>
          <CardDescription>Current payroll calculation settings</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900">Regular Hours Cap</h4>
              <p className="text-2xl font-bold text-blue-600 mt-1">40 hours</p>
              <p className="text-sm text-gray-500 mt-1">Per week before overtime</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900">Overtime Multiplier</h4>
              <p className="text-2xl font-bold text-orange-600 mt-1">1.5x</p>
              <p className="text-sm text-gray-500 mt-1">For overtime-eligible employees</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900">Holiday Multiplier</h4>
              <p className="text-2xl font-bold text-green-600 mt-1">2.0x</p>
              <p className="text-sm text-gray-500 mt-1">For holiday hours worked</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reset Demo Data */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="border-orange-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-700">
              <RefreshCw className="h-5 w-5" />
              Reset Demo Data
            </CardTitle>
            <CardDescription>
              Reset the application to its initial demo state with sample data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5" />
                <div>
                  <p className="font-medium text-orange-800">Warning</p>
                  <p className="text-sm text-orange-700 mt-1">
                    This action will delete ALL existing data and replace it with deterministic demo data,
                    including 10 employees, 2 pay periods, sample timesheets, bonuses, and deductions.
                  </p>
                </div>
              </div>
            </div>

            <div className="text-sm text-gray-600 mb-4">
              <p className="font-medium mb-2">Demo data includes:</p>
              <ul className="list-disc list-inside space-y-1 text-gray-500">
                <li>10 employees (mix of hourly/salary, different departments)</li>
                <li>2 pay periods (1 draft, 1 finalized)</li>
                <li>Timesheet entries with regular, overtime, and holiday hours</li>
                <li>Bonuses (fixed and percentage types)</li>
                <li>Deductions (fixed and percentage, gross and regularOnly)</li>
                <li>Edge cases: overtime ineligible employee, heavy deductions (netPay near 0)</li>
              </ul>
            </div>

            <Button
              onClick={handleResetDemo}
              variant="destructive"
              disabled={resetting}
              className="flex items-center gap-2"
            >
              {resetting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Resetting...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Reset Demo Data
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* Calculation Rules Reference */}
      <Card>
        <CardHeader>
          <CardTitle>Calculation Rules Reference</CardTitle>
          <CardDescription>How payroll is calculated in this system</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 text-sm">
            <div>
              <h4 className="font-medium text-gray-900">Regular Pay</h4>
              <ul className="list-disc list-inside text-gray-600 mt-1">
                <li>Hourly: min(regularHours, 40) × hourlyRate</li>
                <li>Salary: Fixed salaryPerPeriod (hours tracked but not used for pay)</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900">Overtime Pay</h4>
              <ul className="list-disc list-inside text-gray-600 mt-1">
                <li>Starts after 40 hours per week</li>
                <li>If overtimeEligible: overtimeHours × hourlyRate × 1.5</li>
                <li>If not eligible: overtimeHours × hourlyRate (regular rate)</li>
                <li>Salary employees: No overtime pay</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900">Holiday Pay</h4>
              <ul className="list-disc list-inside text-gray-600 mt-1">
                <li>holidayHours × hourlyRate × 2.0</li>
                <li>All salary employees eligible by default</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900">Bonuses</h4>
              <ul className="list-disc list-inside text-gray-600 mt-1">
                <li>Fixed: Flat amount added</li>
                <li>Percent: grossPay × (amount / 100)</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900">Deductions</h4>
              <ul className="list-disc list-inside text-gray-600 mt-1">
                <li>Fixed: Flat amount subtracted</li>
                <li>Percent (gross): grossPay × (amount / 100)</li>
                <li>Percent (regularOnly): regularPay × (amount / 100)</li>
                <li>Net pay floored at $0 (cannot go negative)</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
