const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
initializeApp();
const db=getFirestore();
const REGION='asia-south1';
function requireUser(request){if(!request.auth)throw new HttpsError('unauthenticated','Sign in first.');return request.auth;}
function requireAdmin(request){const auth=requireUser(request);if(auth.token.admin!==true)throw new HttpsError('permission-denied','Administrator access required.');return auth;}
async function notify(uid,title,body,type){const ref=db.collection('notifications').doc();await ref.set({id:ref.id,userId:uid,title,body,type,read:false,createdAt:FieldValue.serverTimestamp()});}

exports.requestCoordinatorRole=onCall({region:REGION},async request=>{
 const auth=requireUser(request);const uid=auth.uid;
 if(auth.token.email_verified!==true||!String(auth.token.email||'').endsWith('@igdtuw.ac.in'))throw new HttpsError('failed-precondition','A verified @igdtuw.ac.in email is required.');
 const userRef=db.collection('users').doc(uid);const userSnap=await userRef.get();
 if(!userSnap.exists)throw new HttpsError('not-found','Student profile not found.');
 const user=userSnap.data();
 if((user.roles||[]).includes('coordinator')&&user.coordinatorApproved===true)throw new HttpsError('already-exists','Coordinator access is already active.');
 const existing=await db.collection('coordinatorRequests').where('uid','==',uid).where('status','==','pending').limit(1).get();
 if(!existing.empty)throw new HttpsError('already-exists','You already have a pending request.');
 const ref=db.collection('coordinatorRequests').doc();
 await ref.set({id:ref.id,uid,name:user.name||'',email:auth.token.email||user.email||'',enrollmentNo:user.enrollmentNo||'',branch:user.branch||'',graduationYear:user.graduationYear||null,status:'pending',createdAt:FieldValue.serverTimestamp()});
 await userRef.set({coordinatorRequestStatus:'pending',coordinatorRequestedAt:FieldValue.serverTimestamp()},{merge:true});
 const adminEmails=['janvi076btcse23@igdtuw.ac.in','anjali025btcse23@igdtuw.ac.in'];
 const admins=await db.collection('users').where('email','in',adminEmails).get();
 await Promise.all(admins.docs.map(d=>notify(d.id,'Coordinator access request',`${user.name||'A student'} has requested T&P Coordinator access.`,'coordinator_request')));
 await notify(uid,'Request submitted','Your T&P Coordinator access request is pending admin review.','coordinator_request_submitted');
 return {success:true};
});

exports.reviewCoordinatorRequest=onCall({region:REGION},async request=>{
 const admin=requireAdmin(request);const {uid,decision}=request.data||{};
 if(typeof uid!=='string'||!['approve','reject'].includes(decision))throw new HttpsError('invalid-argument','A valid student UID and decision are required.');
 const reqSnap=await db.collection('coordinatorRequests').where('uid','==',uid).where('status','==','pending').limit(1).get();
 if(reqSnap.empty)throw new HttpsError('not-found','No pending request exists for this student.');
 const userRef=db.collection('users').doc(uid);const userSnap=await userRef.get();
 if(!userSnap.exists)throw new HttpsError('not-found','Student profile not found.');
 const user=userSnap.data();const reqRef=reqSnap.docs[0].ref;
 if(decision==='approve'){
   const target=await getAuth().getUser(uid);const claims={...(target.customClaims||{}),coordinator:true};
   await getAuth().setCustomUserClaims(uid,claims);
   await userRef.set({roles:Array.from(new Set([...(user.roles||['student']),'student','coordinator'])),role:'student',coordinatorApproved:true,coordinatorRequestStatus:'approved',coordinatorApprovedAt:FieldValue.serverTimestamp(),coordinatorApprovedBy:admin.uid},{merge:true});
   await reqRef.update({status:'approved',reviewedAt:FieldValue.serverTimestamp(),reviewedBy:admin.uid});
   await notify(uid,'Coordinator request approved','Your T&P Coordinator access is now active. Your student features remain available.','coordinator_approved');
 }else{
   await userRef.set({coordinatorRequestStatus:'rejected',coordinatorApproved:false},{merge:true});
   await reqRef.update({status:'rejected',reviewedAt:FieldValue.serverTimestamp(),reviewedBy:admin.uid});
   await notify(uid,'Coordinator request declined','Your T&P Coordinator access request was not approved. You can submit another request later.','coordinator_rejected');
 }
 return {success:true};
});

exports.setCoordinatorRole=onCall({region:REGION},async request=>{
 const admin=requireAdmin(request);const {uid,enabled}=request.data||{};
 if(typeof uid!=='string'||typeof enabled!=='boolean')throw new HttpsError('invalid-argument','A student UID and boolean enabled value are required.');
 const target=await getAuth().getUser(uid);const userRef=db.collection('users').doc(uid);const snap=await userRef.get();
 if(!snap.exists)throw new HttpsError('not-found','Student profile not found.');
 const user=snap.data();const claims={...(target.customClaims||{})};
 if(enabled)claims.coordinator=true;else delete claims.coordinator;
 await getAuth().setCustomUserClaims(uid,claims);
 const roles=new Set(user.roles||['student']);roles.add('student');
 if(enabled)roles.add('coordinator');else roles.delete('coordinator');
 await userRef.set({roles:Array.from(roles),role:'student',coordinatorApproved:enabled,coordinatorRequestStatus:enabled?'approved':'none',coordinatorRoleUpdatedAt:FieldValue.serverTimestamp(),coordinatorRoleUpdatedBy:admin.uid},{merge:true});
 await notify(uid,enabled?'Coordinator access granted':'Coordinator access revoked',enabled?'An administrator granted you T&P Coordinator access.':'Your T&P Coordinator access was revoked. Your student account remains active.','coordinator_role_changed');
 return {success:true};
});
