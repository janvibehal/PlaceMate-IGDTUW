export type UserRole = 'student' | 'coordinator';
export type UserProfile = {
  uid:string; name:string; email:string; enrollmentNo:string; branch:string;
  graduationYear:number; currentYear:3|4; role?:UserRole; roles?:UserRole[];
  coordinatorApproved?:boolean; coordinatorRequestStatus?:'none'|'pending'|'approved'|'rejected';
  semesters:{semester:number;sgpa:number;credits:number}[];
  activeBacklogs:number;deadBacklogs:number;cgpa:number;profileComplete:boolean;
  createdAt?:any;updatedAt?:any;
};
export type ProcessRound = {id:string;name:string;date:string;time:string;venue:string;mode?:'Online'|'Offline'|'Hybrid'|''};
export type Drive = {
  id:string;companyName:string;jobTitle:string;jdUrl?:string;jdName?:string;
  batch:('3rd'|'4th')[];offerType?:string;minCgpa?:number;
  activeBacklogsAllowed?:boolean;deadBacklogsAllowed?:boolean;deadline?:string;
  rounds:ProcessRound[];published:boolean;createdBy:string;createdAt?:any;
};
export type ApplicationStatus='Interested'|'Applied'|'Assessment'|'Interview'|'Selected'|'Rejected'|'Withdrawn';
