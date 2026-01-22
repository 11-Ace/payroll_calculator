# Payroll Calculator MVP+ - QA Checklist

## Employee Management

- [ ] **1. Create Employee** - Can create a new employee with all required fields (name, code, role, department, pay type)
- [ ] **2. Edit Employee** - Can edit existing employee details
- [ ] **3. Delete Employee** - Can delete an employee (cascade deletes timesheets, bonuses, deductions)
- [ ] **4. Activate/Deactivate Employee** - Can toggle employee status between active and inactive
- [ ] **5. Filter Employees** - Can filter employees by department, pay type, and status
- [ ] **6. Employee Code Uniqueness** - System prevents duplicate employee codes

## Pay Period Management

- [ ] **7. Create Pay Period** - Can create a new pay period with name, start date, and end date
- [ ] **8. Finalize Pay Period** - Can finalize a pay period (locks timesheets)
- [ ] **9. Unlock Pay Period** - Can unlock a finalized pay period (re-enables timesheet edits)
- [ ] **10. Finalized Period Lock** - Cannot add/edit/delete timesheets for a finalized pay period

## Timesheet Management

- [ ] **11. Add Timesheet Entry** - Can add a timesheet entry for an employee and pay period
- [ ] **12. Edit Timesheet Entry** - Can edit hours, work type, and notes on existing entries
- [ ] **13. Delete Timesheet Entry** - Can delete a timesheet entry
- [ ] **14. Validation: Negative Hours** - System rejects negative hours with error message
- [ ] **15. Validation: >24 Hours** - System rejects hours greater than 24 per day
- [ ] **16. CSV Import** - Can import timesheets from CSV format

## Payroll Calculation

- [ ] **17. Regular Pay (Hourly)** - Hourly employees receive regularHours * hourlyRate, capped at 40 hours
- [ ] **18. Regular Pay (Salary)** - Salary employees receive fixed salaryPerPeriod regardless of hours
- [ ] **19. Overtime Pay (Eligible)** - Overtime-eligible employees receive overtimeHours * hourlyRate * 1.5
- [ ] **20. Overtime Pay (Ineligible)** - Overtime-ineligible employees receive overtimeHours * hourlyRate (no multiplier)
- [ ] **21. Holiday Pay** - Holiday hours paid at 2x rate
- [ ] **22. Fixed Bonus** - Fixed bonuses add flat amount to gross pay
- [ ] **23. Percent Bonus** - Percent bonuses calculated as grossPay * (amount / 100)
- [ ] **24. Fixed Deduction** - Fixed deductions subtract flat amount
- [ ] **25. Percent Deduction (Gross)** - Percent deductions on gross calculated correctly
- [ ] **26. Percent Deduction (RegularOnly)** - Percent deductions on regularOnly use regularPay as base
- [ ] **27. NetPay Floor at 0** - Net pay cannot go negative; floors at $0 with warning
- [ ] **28. Payroll Run Status** - Can update status from draft → reviewed → finalized

## Reports & Export

- [ ] **29. Summary Display** - Reports page shows total employees, gross, deductions, and net
- [ ] **30. Line Items CSV** - Export includes one row per employee with all pay components
- [ ] **31. Summary CSV** - Export includes totals only (gross, deductions, net, count)

## Edge Cases

- [ ] **32. Employee with No Timesheets** - Calculation handles employees with zero hours
- [ ] **33. Heavy Deductions** - Employee with deductions exceeding gross shows $0 net with warning
- [ ] **34. Salary Employee Overtime** - Salary employees show $0 overtime pay
- [ ] **35. Missing Hourly Rate** - Calculation flags error for hourly employee without rate

## Authentication & Security

- [ ] **36. Login Required** - All pages redirect to login when not authenticated
- [ ] **37. Logout Works** - Logout button successfully ends session
- [ ] **38. Session Persists** - Session persists across page reloads

## UI/UX

- [ ] **39. Loading States** - Loading spinners shown during data fetches
- [ ] **40. Error Messages** - Validation errors displayed clearly to user

## Demo Data

- [ ] **41. Reset Demo Data** - Reset button clears all data and seeds deterministic demo data
- [ ] **42. Demo Data Contents** - Demo includes 10 employees, 2 pay periods, timesheets, bonuses, deductions

---

## Test Data Reference

### Demo Employees
| Code | Name | Department | Pay Type | Rate | OT Eligible | Status |
|------|------|------------|----------|------|-------------|--------|
| EMP001 | Alice Johnson | Engineering | Salary | $2500/wk | No | Active |
| EMP002 | Bob Smith | Engineering | Hourly | $35/hr | Yes | Active |
| EMP003 | Carol White | Design | Hourly | $40/hr | Yes | Active |
| EMP004 | David Brown | Management | Salary | $3000/wk | No | Active |
| EMP005 | Eve Davis | Engineering | Hourly | $25/hr | Yes | Active |
| EMP006 | Frank Miller | Engineering | Hourly | $50/hr | No | Active |
| EMP007 | Grace Wilson | HR | Salary | $2200/wk | No | Active |
| EMP008 | Henry Taylor | Marketing | Hourly | $30/hr | Yes | Active |
| EMP009 | Ivy Anderson | Finance | Salary | $2000/wk | No | Inactive |
| EMP010 | Jack Thomas | Engineering | Hourly | $15/hr | Yes | Active |

### Edge Case Test Scenarios
1. **Bob Smith (EMP002)**: Fixed bonus ($100) + regularOnly percent deduction (5%)
2. **Carol White (EMP003)**: Percent bonus (5%) + gross percent deduction (10%) + overtime hours
3. **Frank Miller (EMP006)**: Overtime-ineligible employee working overtime (should be paid at regular rate)
4. **Jack Thomas (EMP010)**: Heavy fixed deduction ($500) with only $120 earned (netPay should floor at $0)
