/**
 * Payroll Calculation Engine
 * 
 * This module implements all payroll calculation rules:
 * - Regular pay for hourly and salary employees
 * - Overtime calculation (after 40 hours/week, 1.5x multiplier by default)
 * - Holiday pay (2.0x multiplier by default)
 * - Bonuses (fixed and percent types)
 * - Deductions (fixed and percent types, applies to gross or regularOnly)
 * - NetPay floor at 0
 */

import { Decimal } from '@prisma/client/runtime/library';

export interface EmployeeData {
  id: string;
  fullName: string;
  employeeCode: string;
  payType: 'hourly' | 'salary';
  hourlyRate: number | null;
  salaryPerPeriod: number | null;
  overtimeEligible: boolean;
}

export interface TimesheetData {
  date: string;
  hoursWorked: number;
  workType: 'regular' | 'overtime' | 'holiday';
}

export interface BonusData {
  type: 'fixed' | 'percent';
  amount: number;
  reason: string;
}

export interface DeductionData {
  type: 'fixed' | 'percent';
  amount: number;
  reason: string;
  appliesTo: 'gross' | 'regularOnly';
}

export interface PayrollConfig {
  regularHoursCap: number; // Default: 40
  overtimeMultiplier: number; // Default: 1.5
  holidayMultiplier: number; // Default: 2.0
}

export interface PayrollBreakdown {
  regularHours: number;
  overtimeHours: number;
  holidayHours: number;
  regularPay: number;
  overtimePay: number;
  holidayPay: number;
  bonuses: { reason: string; amount: number }[];
  deductions: { reason: string; amount: number }[];
  bonusesTotal: number;
  deductionsTotal: number;
  grossPay: number;
  netPay: number;
  warnings: string[];
  errors: string[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const DEFAULT_CONFIG: PayrollConfig = {
  regularHoursCap: 40,
  overtimeMultiplier: 1.5,
  holidayMultiplier: 2.0,
};

/**
 * Validates timesheet entries
 */
export function validateTimesheetEntry(
  hoursWorked: number,
  isPayPeriodFinalized: boolean
): ValidationResult {
  const errors: string[] = [];

  if (hoursWorked < 0) {
    errors.push('Negative hours not allowed');
  }

  if (hoursWorked > 24) {
    errors.push('Hours above 24 per day not allowed');
  }

  if (isPayPeriodFinalized) {
    errors.push('Cannot edit timesheet for finalized pay period');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates employee data for payroll calculation
 */
export function validateEmployeeForPayroll(employee: EmployeeData): ValidationResult {
  const errors: string[] = [];

  if (employee.payType === 'hourly' && (employee.hourlyRate === null || employee.hourlyRate <= 0)) {
    errors.push(`Missing or invalid hourly rate for hourly employee ${employee.fullName}`);
  }

  if (employee.payType === 'salary' && (employee.salaryPerPeriod === null || employee.salaryPerPeriod <= 0)) {
    errors.push(`Missing or invalid salary for salary employee ${employee.fullName}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Aggregates timesheet entries by work type
 */
export function aggregateTimesheets(timesheets: TimesheetData[]): {
  regularHours: number;
  overtimeHours: number;
  holidayHours: number;
  totalHours: number;
} {
  let regularHours = 0;
  let overtimeHours = 0;
  let holidayHours = 0;

  for (const ts of timesheets ?? []) {
    const hours = Number(ts?.hoursWorked ?? 0);
    switch (ts?.workType) {
      case 'regular':
        regularHours += hours;
        break;
      case 'overtime':
        overtimeHours += hours;
        break;
      case 'holiday':
        holidayHours += hours;
        break;
    }
  }

  return {
    regularHours,
    overtimeHours,
    holidayHours,
    totalHours: regularHours + overtimeHours + holidayHours,
  };
}

/**
 * Calculates regular pay
 */
export function calculateRegularPay(
  employee: EmployeeData,
  regularHours: number,
  config: PayrollConfig = DEFAULT_CONFIG
): number {
  if (employee.payType === 'salary') {
    return Number(employee.salaryPerPeriod ?? 0);
  }

  // Hourly employee
  const hourlyRate = Number(employee.hourlyRate ?? 0);
  const cappedHours = Math.min(regularHours, config.regularHoursCap);
  return cappedHours * hourlyRate;
}

/**
 * Calculates overtime pay
 */
export function calculateOvertimePay(
  employee: EmployeeData,
  overtimeHours: number,
  config: PayrollConfig = DEFAULT_CONFIG
): number {
  // Salary employees don't get overtime pay
  if (employee.payType === 'salary') {
    return 0;
  }

  const hourlyRate = Number(employee.hourlyRate ?? 0);
  
  if (employee.overtimeEligible) {
    return overtimeHours * hourlyRate * config.overtimeMultiplier;
  } else {
    // Not eligible for overtime - paid at regular rate
    return overtimeHours * hourlyRate;
  }
}

/**
 * Calculates holiday pay
 */
export function calculateHolidayPay(
  employee: EmployeeData,
  holidayHours: number,
  config: PayrollConfig = DEFAULT_CONFIG
): number {
  // Both salary and hourly employees get holiday pay
  if (employee.payType === 'salary') {
    // For salary employees, calculate based on implied hourly rate
    // Assuming 40 hours per week for salary employees
    const impliedHourlyRate = Number(employee.salaryPerPeriod ?? 0) / 40;
    return holidayHours * impliedHourlyRate * config.holidayMultiplier;
  }

  const hourlyRate = Number(employee.hourlyRate ?? 0);
  return holidayHours * hourlyRate * config.holidayMultiplier;
}

/**
 * Calculates total bonuses
 */
export function calculateBonuses(
  bonuses: BonusData[],
  grossPay: number
): { total: number; breakdown: { reason: string; amount: number }[] } {
  const breakdown: { reason: string; amount: number }[] = [];
  let total = 0;

  for (const bonus of bonuses ?? []) {
    let amount = 0;
    if (bonus?.type === 'fixed') {
      amount = Number(bonus.amount ?? 0);
    } else if (bonus?.type === 'percent') {
      amount = grossPay * (Number(bonus.amount ?? 0) / 100);
    }
    total += amount;
    breakdown.push({ reason: bonus?.reason ?? 'Unknown', amount });
  }

  return { total, breakdown };
}

/**
 * Calculates total deductions
 */
export function calculateDeductions(
  deductions: DeductionData[],
  grossPay: number,
  regularPay: number
): { total: number; breakdown: { reason: string; amount: number }[] } {
  const breakdown: { reason: string; amount: number }[] = [];
  let total = 0;

  for (const deduction of deductions ?? []) {
    let amount = 0;
    if (deduction?.type === 'fixed') {
      amount = Number(deduction.amount ?? 0);
    } else if (deduction?.type === 'percent') {
      const base = deduction.appliesTo === 'regularOnly' ? regularPay : grossPay;
      amount = base * (Number(deduction.amount ?? 0) / 100);
    }
    total += amount;
    breakdown.push({ reason: deduction?.reason ?? 'Unknown', amount });
  }

  return { total, breakdown };
}

/**
 * Main payroll calculation function
 */
export function calculatePayroll(
  employee: EmployeeData,
  timesheets: TimesheetData[],
  bonuses: BonusData[],
  deductions: DeductionData[],
  config: PayrollConfig = DEFAULT_CONFIG
): PayrollBreakdown {
  const warnings: string[] = [];
  const errors: string[] = [];

  // Validate employee
  const validation = validateEmployeeForPayroll(employee);
  if (!validation.valid) {
    errors.push(...validation.errors);
  }

  // Aggregate hours
  const hours = aggregateTimesheets(timesheets);

  // Calculate pay components
  const regularPay = calculateRegularPay(employee, hours.regularHours, config);
  const overtimePay = calculateOvertimePay(employee, hours.overtimeHours, config);
  const holidayPay = calculateHolidayPay(employee, hours.holidayHours, config);

  // Calculate gross pay (before bonuses and deductions)
  const basePay = regularPay + overtimePay + holidayPay;

  // Calculate bonuses based on base pay
  const bonusResult = calculateBonuses(bonuses, basePay);
  
  // Gross pay includes bonuses
  const grossPay = basePay + bonusResult.total;

  // Calculate deductions based on gross pay
  const deductionResult = calculateDeductions(deductions, grossPay, regularPay);

  // Calculate net pay with floor at 0
  let netPay = grossPay - deductionResult.total;
  if (netPay < 0) {
    warnings.push(`Net pay floored to 0 (was ${netPay.toFixed(2)})`);
    netPay = 0;
  }

  // Add warning for overtime ineligible employees working overtime
  if (!employee.overtimeEligible && hours.overtimeHours > 0) {
    warnings.push(`Employee is not eligible for overtime multiplier - ${hours.overtimeHours} overtime hours paid at regular rate`);
  }

  return {
    regularHours: hours.regularHours,
    overtimeHours: hours.overtimeHours,
    holidayHours: hours.holidayHours,
    regularPay: round(regularPay),
    overtimePay: round(overtimePay),
    holidayPay: round(holidayPay),
    bonuses: bonusResult.breakdown,
    deductions: deductionResult.breakdown,
    bonusesTotal: round(bonusResult.total),
    deductionsTotal: round(deductionResult.total),
    grossPay: round(grossPay),
    netPay: round(netPay),
    warnings,
    errors,
  };
}

/**
 * Rounds to 2 decimal places
 */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Converts Prisma Decimal to number
 */
export function decimalToNumber(value: Decimal | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  return Number(value);
}
