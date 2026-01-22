# Payroll Calculator MVP+

A comprehensive payroll management system for small businesses with variable hours employees.

## Features

- **Employee Management**: Create, edit, activate/deactivate employees with hourly or salary pay types
- **Pay Period Management**: Weekly pay periods with draft/finalized status
- **Timesheet Tracking**: Track regular, overtime, and holiday hours with CSV import
- **Payroll Calculation**: Automated calculation with overtime (1.5x), holiday pay (2x), bonuses, and deductions
- **Reports & Export**: View summaries and export to CSV
- **Demo Data**: Reset to deterministic demo data for testing

## Tech Stack

- **Framework**: Next.js 14 with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js
- **UI**: Tailwind CSS, Framer Motion

## Setup & Run

### Prerequisites
- Node.js 18+
- PostgreSQL database

### Installation

```bash
# Navigate to the project
cd payroll_calculator/nextjs_space

# Install dependencies (if needed)
yarn install

# Generate Prisma client
yarn prisma generate

# Push schema to database
yarn prisma db push

# Seed demo data
yarn prisma db seed

# Start development server
yarn dev
```

### Environment Variables

The `.env` file should contain:
- `DATABASE_URL`: PostgreSQL connection string
- `NEXTAUTH_SECRET`: Secret for session encryption
- `NEXTAUTH_URL`: Application URL (e.g., http://localhost:3000)

## Payroll Calculation Rules

The payroll calculation engine is implemented in `lib/payroll-engine.ts`.

### Regular Pay
- **Hourly employees**: `min(regularHours, 40) × hourlyRate`
- **Salary employees**: Fixed `salaryPerPeriod` (hours tracked but not used for pay)

### Overtime Pay (after 40 hours/week)
- **Eligible employees**: `overtimeHours × hourlyRate × 1.5`
- **Ineligible employees**: `overtimeHours × hourlyRate` (regular rate)
- **Salary employees**: No overtime pay

### Holiday Pay
- `holidayHours × hourlyRate × 2.0`
- All salary employees eligible by default

### Bonuses
- **Fixed**: Flat amount added
- **Percent**: `basePay × (amount / 100)`

### Deductions
- **Fixed**: Flat amount subtracted
- **Percent (gross)**: `grossPay × (amount / 100)`
- **Percent (regularOnly)**: `regularPay × (amount / 100)`

### Net Pay
- `netPay = grossPay - totalDeductions`
- Floor at $0 (cannot go negative)

## Running Tests

```bash
# Run payroll engine unit tests
cd payroll_calculator/nextjs_space
npx ts-node lib/payroll-engine.test.ts
```

The test file includes tests for:
- Validation rules (negative hours, >24 hours, finalized period)
- Regular pay calculation (hourly and salary)
- Overtime calculation (eligible and ineligible)
- Holiday pay calculation
- Bonus application (fixed and percent)
- Deduction application (fixed, percent, gross, regularOnly)
- Net pay floor at 0

## Reset Demo Data

1. Go to **Settings** page in the application
2. Click **Reset Demo Data** button
3. Confirm the action

This will:
- Delete all existing data
- Create 10 demo employees (mix of hourly/salary, different departments)
- Create 2 pay periods (1 draft, 1 finalized)
- Create sample timesheets with regular, overtime, and holiday hours
- Create sample bonuses (fixed and percent types)
- Create sample deductions (various types and appliesTo values)

## Database Schema Overview

### Entities

1. **Employee**: Workers with pay type (hourly/salary), rates, OT eligibility
2. **PayPeriod**: Weekly periods with draft/finalized status
3. **TimesheetEntry**: Daily hours by work type (regular/overtime/holiday)
4. **PayrollRun**: Calculated payroll for a period with totals
5. **PayrollLineItem**: Per-employee breakdown within a payroll run
6. **Bonus**: Fixed or percent bonuses per employee per period
7. **Deduction**: Fixed or percent deductions with appliesTo (gross/regularOnly)

### Key Relationships
- Employee → TimesheetEntries, PayrollLineItems, Bonuses, Deductions
- PayPeriod → TimesheetEntries, PayrollRuns, Bonuses, Deductions
- PayrollRun → PayrollLineItems

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | /api/employees | List/Create employees |
| GET/PUT/DELETE | /api/employees/[id] | Employee CRUD |
| GET/POST | /api/pay-periods | List/Create pay periods |
| GET/PUT/DELETE | /api/pay-periods/[id] | Pay period CRUD |
| GET/POST | /api/timesheets | List/Create timesheets |
| PUT/DELETE | /api/timesheets/[id] | Timesheet CRUD |
| POST | /api/timesheets/import | Import timesheets from CSV |
| GET/POST | /api/payroll-runs | List/Create payroll runs |
| GET/PUT/DELETE | /api/payroll-runs/[id] | Payroll run CRUD |
| POST | /api/payroll-runs/[id]/calculate | Calculate payroll |
| GET/POST | /api/bonuses | List/Create bonuses |
| DELETE | /api/bonuses/[id] | Delete bonus |
| GET/POST | /api/deductions | List/Create deductions |
| DELETE | /api/deductions/[id] | Delete deduction |
| GET | /api/reports/export | Export payroll to CSV |
| POST | /api/reset-demo | Reset to demo data |

## QA Checklist

See `QA_CHECKLIST.md` for a comprehensive 42-point test checklist covering:
- Employee CRUD operations
- Pay period management
- Timesheet validation
- Payroll calculation accuracy
- Bonus and deduction application
- CSV export functionality
- Edge cases

## License

MIT
