import { prisma } from '../lib/db';
import bcrypt from 'bcryptjs';

const EMPLOYEES = [
  { fullName: 'Alice Johnson', employeeCode: 'EMP001', role: 'Software Engineer', department: 'Engineering', payType: 'salary' as const, salaryPerPeriod: 2500, overtimeEligible: false, status: 'active' as const },
  { fullName: 'Bob Smith', employeeCode: 'EMP002', role: 'QA Engineer', department: 'Engineering', payType: 'hourly' as const, hourlyRate: 35, overtimeEligible: true, status: 'active' as const },
  { fullName: 'Carol White', employeeCode: 'EMP003', role: 'Designer', department: 'Design', payType: 'hourly' as const, hourlyRate: 40, overtimeEligible: true, status: 'active' as const },
  { fullName: 'David Brown', employeeCode: 'EMP004', role: 'Project Manager', department: 'Management', payType: 'salary' as const, salaryPerPeriod: 3000, overtimeEligible: false, status: 'active' as const },
  { fullName: 'Eve Davis', employeeCode: 'EMP005', role: 'Junior Developer', department: 'Engineering', payType: 'hourly' as const, hourlyRate: 25, overtimeEligible: true, status: 'active' as const },
  { fullName: 'Frank Miller', employeeCode: 'EMP006', role: 'Senior Developer', department: 'Engineering', payType: 'hourly' as const, hourlyRate: 50, overtimeEligible: false, status: 'active' as const },
  { fullName: 'Grace Wilson', employeeCode: 'EMP007', role: 'HR Manager', department: 'HR', payType: 'salary' as const, salaryPerPeriod: 2200, overtimeEligible: false, status: 'active' as const },
  { fullName: 'Henry Taylor', employeeCode: 'EMP008', role: 'Marketing Specialist', department: 'Marketing', payType: 'hourly' as const, hourlyRate: 30, overtimeEligible: true, status: 'active' as const },
  { fullName: 'Ivy Anderson', employeeCode: 'EMP009', role: 'Accountant', department: 'Finance', payType: 'salary' as const, salaryPerPeriod: 2000, overtimeEligible: false, status: 'inactive' as const },
  { fullName: 'Jack Thomas', employeeCode: 'EMP010', role: 'Intern', department: 'Engineering', payType: 'hourly' as const, hourlyRate: 15, overtimeEligible: true, status: 'active' as const },
];

const PAY_PERIODS = [
  { name: 'Week 1 - Jan 2026', startDate: new Date('2026-01-05'), endDate: new Date('2026-01-11'), status: 'draft' as const },
  { name: 'Week 2 - Jan 2026', startDate: new Date('2026-01-12'), endDate: new Date('2026-01-18'), status: 'finalized' as const },
];

async function seed() {
  console.log('Seeding database...');

  // Clean existing data
  console.log('Cleaning existing data...');
  await prisma.payrollLineItem.deleteMany({});
  await prisma.payrollRun.deleteMany({});
  await prisma.bonus.deleteMany({});
  await prisma.deduction.deleteMany({});
  await prisma.timesheetEntry.deleteMany({});
  await prisma.payPeriod.deleteMany({});
  await prisma.employee.deleteMany({});
  await prisma.session.deleteMany({});
  await prisma.account.deleteMany({});
  await prisma.user.deleteMany({});

  // Create default user
  console.log('Creating default user...');
  const hashedPassword = await bcrypt.hash('johndoe123', 10);
  await prisma.user.create({
    data: {
      email: 'john@doe.com',
      password: hashedPassword,
      name: 'John Doe',
    },
  });

  // Create employees
  console.log('Creating employees...');
  const createdEmployees: any[] = [];
  for (const emp of EMPLOYEES) {
    const created = await prisma.employee.create({
      data: {
        ...emp,
        bankInfo: `Bank: ABC Bank, Account: ****${Math.floor(1000 + Math.random() * 9000)}`,
      },
    });
    createdEmployees.push(created);
    console.log(`  Created: ${emp.fullName}`);
  }

  // Create pay periods
  console.log('Creating pay periods...');
  const createdPayPeriods: any[] = [];
  for (const pp of PAY_PERIODS) {
    const created = await prisma.payPeriod.create({ data: pp });
    createdPayPeriods.push(created);
    console.log(`  Created: ${pp.name}`);
  }

  // Create timesheets for Week 1 (draft)
  console.log('Creating timesheet entries...');
  const week1 = createdPayPeriods[0];

  const timesheetData = [
    // Bob Smith (EMP002) - Regular hours (under 40)
    { employeeCode: 'EMP002', date: new Date('2026-01-06'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP002', date: new Date('2026-01-07'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP002', date: new Date('2026-01-08'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP002', date: new Date('2026-01-09'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP002', date: new Date('2026-01-10'), hoursWorked: 6, workType: 'regular' as const },

    // Carol White (EMP003) - Regular + Overtime
    { employeeCode: 'EMP003', date: new Date('2026-01-06'), hoursWorked: 10, workType: 'regular' as const },
    { employeeCode: 'EMP003', date: new Date('2026-01-07'), hoursWorked: 10, workType: 'regular' as const },
    { employeeCode: 'EMP003', date: new Date('2026-01-08'), hoursWorked: 10, workType: 'regular' as const },
    { employeeCode: 'EMP003', date: new Date('2026-01-09'), hoursWorked: 10, workType: 'regular' as const },
    { employeeCode: 'EMP003', date: new Date('2026-01-10'), hoursWorked: 5, workType: 'overtime' as const },

    // Eve Davis (EMP005) - Regular + Holiday
    { employeeCode: 'EMP005', date: new Date('2026-01-06'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP005', date: new Date('2026-01-07'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP005', date: new Date('2026-01-08'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP005', date: new Date('2026-01-09'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP005', date: new Date('2026-01-11'), hoursWorked: 8, workType: 'holiday' as const },

    // Frank Miller (EMP006) - Overtime ineligible working overtime
    { employeeCode: 'EMP006', date: new Date('2026-01-06'), hoursWorked: 10, workType: 'regular' as const },
    { employeeCode: 'EMP006', date: new Date('2026-01-07'), hoursWorked: 10, workType: 'regular' as const },
    { employeeCode: 'EMP006', date: new Date('2026-01-08'), hoursWorked: 10, workType: 'regular' as const },
    { employeeCode: 'EMP006', date: new Date('2026-01-09'), hoursWorked: 10, workType: 'regular' as const },
    { employeeCode: 'EMP006', date: new Date('2026-01-10'), hoursWorked: 10, workType: 'overtime' as const },

    // Henry Taylor (EMP008) - Regular hours
    { employeeCode: 'EMP008', date: new Date('2026-01-06'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP008', date: new Date('2026-01-07'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP008', date: new Date('2026-01-08'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP008', date: new Date('2026-01-09'), hoursWorked: 8, workType: 'regular' as const },
    { employeeCode: 'EMP008', date: new Date('2026-01-10'), hoursWorked: 8, workType: 'regular' as const },

    // Jack Thomas (EMP010) - Heavy deductions test case
    { employeeCode: 'EMP010', date: new Date('2026-01-06'), hoursWorked: 4, workType: 'regular' as const },
    { employeeCode: 'EMP010', date: new Date('2026-01-07'), hoursWorked: 4, workType: 'regular' as const },
  ];

  for (const ts of timesheetData) {
    const employee = createdEmployees.find(e => e.employeeCode === ts.employeeCode);
    if (employee) {
      await prisma.timesheetEntry.create({
        data: {
          employeeId: employee.id,
          payPeriodId: week1.id,
          date: ts.date,
          hoursWorked: ts.hoursWorked,
          workType: ts.workType,
        },
      });
    }
  }
  console.log(`  Created ${timesheetData.length} timesheet entries`);

  // Create bonuses
  console.log('Creating bonuses...');
  const bobSmith = createdEmployees.find(e => e.employeeCode === 'EMP002');
  const carolWhite = createdEmployees.find(e => e.employeeCode === 'EMP003');
  const jackThomas = createdEmployees.find(e => e.employeeCode === 'EMP010');

  if (bobSmith) {
    await prisma.bonus.create({
      data: {
        employeeId: bobSmith.id,
        payPeriodId: week1.id,
        type: 'fixed',
        amount: 100,
        reason: 'Performance bonus',
      },
    });
    console.log('  Created fixed bonus for Bob Smith');
  }

  if (carolWhite) {
    await prisma.bonus.create({
      data: {
        employeeId: carolWhite.id,
        payPeriodId: week1.id,
        type: 'percent',
        amount: 5,
        reason: 'Project completion bonus',
      },
    });
    console.log('  Created percent bonus for Carol White');
  }

  // Create deductions
  console.log('Creating deductions...');
  if (carolWhite) {
    await prisma.deduction.create({
      data: {
        employeeId: carolWhite.id,
        payPeriodId: week1.id,
        type: 'percent',
        amount: 10,
        reason: 'Health insurance',
        appliesTo: 'gross',
      },
    });
    console.log('  Created percent deduction (gross) for Carol White');
  }

  if (jackThomas) {
    await prisma.deduction.create({
      data: {
        employeeId: jackThomas.id,
        payPeriodId: week1.id,
        type: 'fixed',
        amount: 500,
        reason: 'Salary advance repayment',
        appliesTo: 'gross',
      },
    });
    console.log('  Created heavy fixed deduction for Jack Thomas (edge case: netPay near 0)');
  }

  if (bobSmith) {
    await prisma.deduction.create({
      data: {
        employeeId: bobSmith.id,
        payPeriodId: week1.id,
        type: 'percent',
        amount: 5,
        reason: 'Retirement contribution',
        appliesTo: 'regularOnly',
      },
    });
    console.log('  Created percent deduction (regularOnly) for Bob Smith');
  }

  console.log('\nSeed completed successfully!');
  console.log(`\nSummary:`);
  console.log(`  - 1 user (john@doe.com)`);
  console.log(`  - ${createdEmployees.length} employees`);
  console.log(`  - ${createdPayPeriods.length} pay periods`);
  console.log(`  - ${timesheetData.length} timesheet entries`);
  console.log(`  - 2 bonuses`);
  console.log(`  - 3 deductions`);
}

seed()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
