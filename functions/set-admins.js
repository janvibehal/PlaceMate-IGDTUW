// Run once from the repository root after both admin users exist in Firebase Authentication.
// Provide a service-account JSON path via GOOGLE_APPLICATION_CREDENTIALS.
// Never commit the service-account JSON file.
const admin=require('firebase-admin');
admin.initializeApp({credential:admin.credential.applicationDefault()});
const emails=['janvi076btcse23@igdtuw.ac.in','anjali025btcse23@igdtuw.ac.in'];
(async()=>{
 for(const email of emails){
  const user=await admin.auth().getUserByEmail(email);
  if(!user.emailVerified){const link=await admin.auth().generateEmailVerificationLink(email);console.log(`Verify ${email} using this link, then rerun the script:\\n${link}`);throw new Error(`${email} is not verified yet. Open the verification link above, then rerun.`);}
  await admin.auth().setCustomUserClaims(user.uid,{...(user.customClaims||{}),admin:true});
  await admin.firestore().collection('users').doc(user.uid).set({uid:user.uid,name:user.displayName||email.split('@')[0],email,roles:['student'],role:'student',adminProvisioned:true},{merge:true});
  console.log(`Admin claim assigned: ${email} (${user.uid})`);
 }
 await admin.app().delete();
})().catch(error=>{console.error(error);process.exit(1);});
