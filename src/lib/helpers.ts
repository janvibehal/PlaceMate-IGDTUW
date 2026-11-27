import { UserProfile, Drive } from '../types';
export function calculateCgpa(semesters: UserProfile['semesters']) {
  const valid = semesters.filter(s => Number.isFinite(s.sgpa) && s.sgpa >= 0 && s.sgpa <= 10 && s.credits > 0);
  const credits = valid.reduce((sum, s) => sum + s.credits, 0);
  return credits ? Number((valid.reduce((sum, s) => sum + s.sgpa * s.credits, 0) / credits).toFixed(2)) : 0;
}
export function isEligible(user: UserProfile, drive: Drive) {
  const reasons: string[] = [];
  const batch = user.currentYear === 3 ? '3rd' : '4th';
  if (drive.batch?.length && !drive.batch.includes(batch)) reasons.push('Your year is not included in this drive');
  if (drive.minCgpa !== undefined && drive.minCgpa !== null && user.cgpa < drive.minCgpa) reasons.push(`CGPA ${user.cgpa.toFixed(2)} is below the required ${drive.minCgpa.toFixed(2)}`);
  if (drive.activeBacklogsAllowed === false && user.activeBacklogs > 0) reasons.push('Active backlogs are not allowed');
  if (drive.deadBacklogsAllowed === false && user.deadBacklogs > 0) reasons.push('Dead backlogs are not allowed');
  return { eligible: reasons.length === 0, reasons };
}
export function newId() { return `${Date.now()}_${Math.random().toString(36).slice(2,8)}`; }
