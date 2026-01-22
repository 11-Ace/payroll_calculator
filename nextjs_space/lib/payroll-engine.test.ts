/**
 * Unit Tests for Payroll Calculation Engine
 * 
 * Run with: npx ts-node lib/payroll-engine.test.ts
 * Or integrate with Jest: npx jest lib/payroll-engine.test.ts
 */

import {
  validateTimesheetEntry,
  validateEmployeeForPayroll,
  aggregateTimesheets,
  calculateRegularPay,
  calculateOvertimePay,
  calculateHolidayPay,
  calculateBonuses,
  calculateDeductions,
  calculatePayroll,
  EmployeeData,
  TimesheetData,
  BonusData,
  DeductionData,
  PayrollConfig,
} from './payroll-engine';

// Test utilities
let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`\u2713 ${name}`);
  } catch (error: any) {
    failed++;
    console.log(`\u2717 ${name}`);
    console.log(`  Error: ${error?.message ?? error}`);
  }
}

function assertEqual<T>(actual: T, expected: T, message?: string) {
  if (actual !== expected) {
    throw new Error(
      message ?? `Expected ${expected}, got ${actual}`
    );
  }
}

function assertClose(actual: number, expected: number, tolerance = 0.01) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`Expected ${expected} (\u00b1${tolerance}), got ${actual}`);
  }
}

function assertTrue(condition: boolean, message?: string) {
  if (!condition) {
    throw new Error(message ?? 'Expected true');
  }
}

function assertFalse(condition: boolean, message?: string) {
  if (condition) {
    throw new Error(message ?? 'Expected false');
  }
}

// Test fixtures
const hourlyEmployee: EmployeeData = {
  id: '1',
  fullName: 'Test Hourly',
  employeeCode: 'TEST001',
  payType: 'hourly',
  hourlyRate: 25,
  salaryPerPeriod: null,
  overtimeEligible: true,
};

const salaryEmployee: EmployeeData = {
  id: '2',
  fullName: 'Test Salary',
  employeeCode: 'TEST002',
  payType: 'salary',
  hourlyRate: null,
  salaryPerPeriod: 2000,
  overtimeEligible: false,
};

const hourlyNotOTEligible: EmployeeData = {
  id: '3',
  fullName: 'Test Hourly No OT',
  employeeCode: 'TEST003',
  payType: 'hourly',
  hourlyRate: 50,
  salaryPerPeriod: null,
  overtimeEligible: false,
};

console.log('\n=== Payroll Engine Unit Tests ===\n');

// 1. Validation Tests
console.log('--- Validation Tests ---');

test('validateTimesheetEntry: valid entry passes', () => {
  const result = validateTimesheetEntry(8, false);
  assertTrue(result.valid);
  assertEqual(result.errors.length, 0);
});

test('validateTimesheetEntry: negative hours fails', () => {
  const result = validateTimesheetEntry(-1, false);
  assertFalse(result.valid);
  assertTrue(result.errors.includes('Negative hours not allowed'));
});

test('validateTimesheetEntry: hours > 24 fails', () => {
  const result = validateTimesheetEntry(25, false);
  assertFalse(result.valid);
  assertTrue(result.errors.includes('Hours above 24 per day not allowed'));
});

test('validateTimesheetEntry: finalized pay period fails', () => {
  const result = validateTimesheetEntry(8, true);
  assertFalse(result.valid);
  assertTrue(result.errors.includes('Cannot edit timesheet for finalized pay period'));
});

test('validateEmployeeForPayroll: hourly without rate fails', () => {
  const employee: EmployeeData = { ...hourlyEmployee, hourlyRate: null };
  const result = validateEmployeeForPayroll(employee);
  assertFalse(result.valid);
});

test('validateEmployeeForPayroll: salary without amount fails', () => {
  const employee: EmployeeData = { ...salaryEmployee, salaryPerPeriod: null };
  const result = validateEmployeeForPayroll(employee);
  assertFalse(result.valid);
});

// 2. Aggregation Tests
console.log('\n--- Aggregation Tests ---');

test('aggregateTimesheets: correctly sums by type', () => {
  const timesheets: TimesheetData[] = [
    { date: '2026-01-06', hoursWorked: 8, workType: 'regular' },
    { date: '2026-01-07', hoursWorked: 8, workType: 'regular' },
    { date: '2026-01-08', hoursWorked: 4, workType: 'overtime' },
    { date: '2026-01-09', hoursWorked: 8, workType: 'holiday' },
  ];
  const result = aggregateTimesheets(timesheets);
  assertEqual(result.regularHours, 16);
  assertEqual(result.overtimeHours, 4);
  assertEqual(result.holidayHours, 8);
  assertEqual(result.totalHours, 28);
});

test('aggregateTimesheets: handles empty array', () => {
  const result = aggregateTimesheets([]);
  assertEqual(result.totalHours, 0);
});

// 3. Regular Pay Tests
console.log('\n--- Regular Pay Tests ---');

test('calculateRegularPay: hourly under cap', () => {
  const pay = calculateRegularPay(hourlyEmployee, 35);
  assertClose(pay, 35 * 25); // 35 hours * $25/hr = $875
});

test('calculateRegularPay: hourly at cap', () => {
  const pay = calculateRegularPay(hourlyEmployee, 40);
  assertClose(pay, 40 * 25); // 40 hours * $25/hr = $1000
});

test('calculateRegularPay: hourly over cap (capped at 40)', () => {
  const pay = calculateRegularPay(hourlyEmployee, 50);
  assertClose(pay, 40 * 25); // Capped at 40 hours
});

test('calculateRegularPay: salary ignores hours', () => {
  const pay = calculateRegularPay(salaryEmployee, 50);
  assertClose(pay, 2000); // Fixed salary
});

// 4. Overtime Pay Tests
console.log('\n--- Overtime Pay Tests ---');

test('calculateOvertimePay: eligible employee gets 1.5x', () => {
  const pay = calculateOvertimePay(hourlyEmployee, 10);
  assertClose(pay, 10 * 25 * 1.5); // $375
});

test('calculateOvertimePay: ineligible employee gets 1x', () => {
  const pay = calculateOvertimePay(hourlyNotOTEligible, 10);
  assertClose(pay, 10 * 50 * 1.0); // $500 (regular rate)
});

test('calculateOvertimePay: salary employee gets $0', () => {
  const pay = calculateOvertimePay(salaryEmployee, 10);
  assertClose(pay, 0);
});

// 5. Holiday Pay Tests
console.log('\n--- Holiday Pay Tests ---');

test('calculateHolidayPay: hourly employee gets 2x', () => {
  const pay = calculateHolidayPay(hourlyEmployee, 8);
  assertClose(pay, 8 * 25 * 2.0); // $400
});

test('calculateHolidayPay: salary employee gets holiday pay', () => {
  // Implied hourly rate = $2000 / 40 = $50
  const pay = calculateHolidayPay(salaryEmployee, 8);
  assertClose(pay, 8 * 50 * 2.0); // $800
});

// 6. Bonus Tests
console.log('\n--- Bonus Tests ---');

test('calculateBonuses: fixed bonus', () => {
  const bonuses: BonusData[] = [{ type: 'fixed', amount: 100, reason: 'Bonus' }];
  const result = calculateBonuses(bonuses, 1000);
  assertClose(result.total, 100);
});

test('calculateBonuses: percent bonus', () => {
  const bonuses: BonusData[] = [{ type: 'percent', amount: 10, reason: 'Bonus' }];
  const result = calculateBonuses(bonuses, 1000);
  assertClose(result.total, 100); // 10% of $1000
});

test('calculateBonuses: multiple bonuses', () => {
  const bonuses: BonusData[] = [
    { type: 'fixed', amount: 50, reason: 'Bonus 1' },
    { type: 'percent', amount: 5, reason: 'Bonus 2' },
  ];
  const result = calculateBonuses(bonuses, 1000);
  assertClose(result.total, 100); // $50 + 5% of $1000 = $100
});

// 7. Deduction Tests
console.log('\n--- Deduction Tests ---');

test('calculateDeductions: fixed deduction', () => {
  const deductions: DeductionData[] = [
    { type: 'fixed', amount: 200, reason: 'Tax', appliesTo: 'gross' },
  ];
  const result = calculateDeductions(deductions, 2000, 1500);
  assertClose(result.total, 200);
});

test('calculateDeductions: percent on gross', () => {
  const deductions: DeductionData[] = [
    { type: 'percent', amount: 10, reason: 'Tax', appliesTo: 'gross' },
  ];
  const result = calculateDeductions(deductions, 2000, 1500);
  assertClose(result.total, 200); // 10% of $2000
});

test('calculateDeductions: percent on regularOnly', () => {
  const deductions: DeductionData[] = [
    { type: 'percent', amount: 10, reason: 'Tax', appliesTo: 'regularOnly' },
  ];
  const result = calculateDeductions(deductions, 2000, 1500);
  assertClose(result.total, 150); // 10% of $1500
});

// 8. Full Payroll Calculation Tests
console.log('\n--- Full Payroll Calculation Tests ---');

test('calculatePayroll: hourly employee basic calculation', () => {
  const timesheets: TimesheetData[] = [
    { date: '2026-01-06', hoursWorked: 40, workType: 'regular' },
  ];
  const result = calculatePayroll(hourlyEmployee, timesheets, [], []);
  assertClose(result.regularPay, 1000); // 40 * $25
  assertClose(result.grossPay, 1000);
  assertClose(result.netPay, 1000);
});

test('calculatePayroll: hourly with overtime', () => {
  const timesheets: TimesheetData[] = [
    { date: '2026-01-06', hoursWorked: 40, workType: 'regular' },
    { date: '2026-01-07', hoursWorked: 10, workType: 'overtime' },
  ];
  const result = calculatePayroll(hourlyEmployee, timesheets, [], []);
  assertClose(result.regularPay, 1000); // 40 * $25
  assertClose(result.overtimePay, 375); // 10 * $25 * 1.5
  assertClose(result.grossPay, 1375);
});

test('calculatePayroll: salary employee ignores hours for pay', () => {
  const timesheets: TimesheetData[] = [
    { date: '2026-01-06', hoursWorked: 50, workType: 'regular' },
  ];
  const result = calculatePayroll(salaryEmployee, timesheets, [], []);
  assertClose(result.regularPay, 2000); // Fixed salary
  assertEqual(result.regularHours, 50); // Hours still tracked
});

test('calculatePayroll: with bonuses and deductions', () => {
  const timesheets: TimesheetData[] = [
    { date: '2026-01-06', hoursWorked: 40, workType: 'regular' },
  ];
  const bonuses: BonusData[] = [{ type: 'fixed', amount: 100, reason: 'Bonus' }];
  const deductions: DeductionData[] = [
    { type: 'fixed', amount: 50, reason: 'Tax', appliesTo: 'gross' },
  ];
  const result = calculatePayroll(hourlyEmployee, timesheets, bonuses, deductions);
  assertClose(result.regularPay, 1000);
  assertClose(result.bonusesTotal, 100);
  assertClose(result.grossPay, 1100); // $1000 + $100 bonus
  assertClose(result.deductionsTotal, 50);
  assertClose(result.netPay, 1050); // $1100 - $50
});

test('calculatePayroll: netPay floored at 0', () => {
  const timesheets: TimesheetData[] = [
    { date: '2026-01-06', hoursWorked: 8, workType: 'regular' },
  ];
  const deductions: DeductionData[] = [
    { type: 'fixed', amount: 1000, reason: 'Large deduction', appliesTo: 'gross' },
  ];
  const result = calculatePayroll(hourlyEmployee, timesheets, [], deductions);
  assertClose(result.regularPay, 200); // 8 * $25
  assertClose(result.netPay, 0); // Floored at 0
  assertTrue(result.warnings.some(w => w.includes('floored')));
});

test('calculatePayroll: overtime ineligible employee warning', () => {
  const timesheets: TimesheetData[] = [
    { date: '2026-01-06', hoursWorked: 10, workType: 'overtime' },
  ];
  const result = calculatePayroll(hourlyNotOTEligible, timesheets, [], []);
  assertClose(result.overtimePay, 500); // 10 * $50 (no multiplier)
  assertTrue(result.warnings.some(w => w.includes('not eligible for overtime')));
});

// Summary
console.log('\n=== Test Summary ===');
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Total: ${passed + failed}`);

if (failed > 0) {
  process.exit(1);
}
