import React,{useState} from 'react';
import {Alert,Text,TouchableOpacity,View,Image} from 'react-native';
import {createUserWithEmailAndPassword,signInWithEmailAndPassword,sendEmailVerification,signOut,deleteUser} from 'firebase/auth';
import {doc,getDoc,setDoc,serverTimestamp,deleteDoc} from 'firebase/firestore';
import {auth,db} from '../lib/firebase';
import {useAuth} from '../context/AuthContext';
import {Btn,Field,Heading,Page,Pill,C} from '../components/UI';

const COLLEGE_DOMAIN='igdtuw.ac.in';
const BRANCHES=['CSE','CSAI','ECE','ECAI','IT','AIML','MAE','MAC'];
export default function AuthScreen(){
 const [mode,setMode]=useState<'login'|'register'>('login');
 const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [confirmPassword,setConfirmPassword]=useState('');
 const [name,setName]=useState('');const [enrollment,setEnrollment]=useState('');
 const [branch,setBranch]=useState('');const [year,setYear]=useState<'3'|'4'|''>('');
 const [grad,setGrad]=useState('');const [busy,setBusy]=useState(false);const [feedback,setFeedback]=useState<{kind:'success'|'error';text:string}|null>(null);
 const {refresh}=useAuth();
 const submit=async()=>{
  try{
   setBusy(true);setFeedback(null);const clean=email.trim().toLowerCase();
   if(!clean||!password)throw new Error('Enter your college email and password.');
   if(!clean.endsWith('@'+COLLEGE_DOMAIN))throw new Error('Use your @igdtuw.ac.in college email address.');
   if(password.length<6)throw new Error('Password must contain at least 6 characters.');
   if(mode==='register'&&password!==confirmPassword)throw new Error('Passwords do not match.');
   if(mode==='register'){
    if(!name.trim()||!enrollment.trim()||!branch||!year)throw new Error('Enter your name, enrollment number, branch and current year.');
    if(!/^20\d{2}$/.test(grad))throw new Error('Enter a valid graduation year.');
    const cred=await createUserWithEmailAndPassword(auth,clean,password);
    const profile={uid:cred.user.uid,name:name.trim(),email:clean,enrollmentNo:enrollment.trim(),branch,graduationYear:Number(grad),currentYear:Number(year) as 3|4,role:'student',roles:['student'],coordinatorApproved:false,coordinatorRequestStatus:'none',semesters:[],activeBacklogs:0,deadBacklogs:0,cgpa:0,profileComplete:false,createdAt:serverTimestamp()};
    try {
     await setDoc(doc(db,'users',cred.user.uid),profile);
     await sendEmailVerification(cred.user);
    } catch (setupError) {
     // Roll back the partially-created account/profile where possible.
     try { await deleteDoc(doc(db,'users',cred.user.uid)); } catch {}
     try { await deleteUser(cred.user); } catch {}
     await signOut(auth);
     throw new Error(`Account setup failed: ${(setupError as any)?.message || 'Please try again.'}`);
    }
    await signOut(auth);
    setFeedback({kind:'success',text:'Account created. A verification link has been sent to your college email. Verify it before signing in.'});
    return;
   }else{
    const cred=await signInWithEmailAndPassword(auth,clean,password);
    if(!cred.user.emailVerified){await sendEmailVerification(cred.user);await signOut(auth);throw new Error('Verify your college email first. We have sent another verification link.');}
    const snap=await getDoc(doc(db,'users',cred.user.uid));
    if(!snap.exists()){await signOut(auth);throw new Error('Student profile not found. Please contact the placement team.');}
   }
   await refresh();
  }catch(e:any){const message=e.message||'Something went wrong';setFeedback({kind:'error',text:message});Alert.alert('PlaceMate',message);}
  finally{setBusy(false);}
 };
 const chip=(key:string,label:string,selected:boolean,onPress:()=>void)=><TouchableOpacity key={key} onPress={onPress} style={{paddingVertical:10,paddingHorizontal:14,borderRadius:14,backgroundColor:selected?C.blue:'#EEF2EE',marginRight:8,marginBottom:8}}><Text style={{fontWeight:'700',color:selected?C.white:C.navy}}>{label}</Text></TouchableOpacity>;
 return <Page>
  <View style={{marginTop:22,marginBottom:28,alignItems:'flex-start'}}><Image source={require('../../logo.png')} style={{width:76,height:76,resizeMode:'contain',marginBottom:14}}/><Pill text="IGDTUW · CAMPUS PLACEMENT COMPANION"/><Text style={{fontSize:39,fontWeight:'800',letterSpacing:-1.3,color:C.navy,marginTop:13}}>PlaceMate.</Text><Text style={{color:C.muted,fontSize:15,marginTop:5}}>Your campus placements, thoughtfully organised.</Text></View>
  <Heading sub={mode==='login'?'Sign in to continue to your placement space.':'Use your IGDTUW email to create a student account.'}>{mode==='login'?'Welcome back':'Create your account'}</Heading>
  {feedback&&<View style={{backgroundColor:feedback.kind==='success'?'#EAF7EE':'#FFF0EF',borderWidth:1,borderColor:feedback.kind==='success'?'#B9E3C5':'#F2C5C1',padding:13,borderRadius:13,marginBottom:14}}><Text style={{color:feedback.kind==='success'?C.green:C.red,fontWeight:'700',lineHeight:20}}>{feedback.kind==='success'?'✓ ':''}{feedback.text}</Text></View>}
  {mode==='register'&&<><Field label="Full name" value={name} onChangeText={setName}/><Field label="Enrollment number" value={enrollment} onChangeText={setEnrollment}/><Text style={{fontWeight:'700',color:C.navy,marginBottom:8}}>Branch <Text style={{color:C.muted,fontWeight:'400'}}>(choose one)</Text></Text><View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:12}}>{BRANCHES.map(b=>chip(b,b,branch===b,()=>setBranch(b)))}</View><Text style={{fontWeight:'700',color:C.navy,marginBottom:8}}>Current year <Text style={{color:C.muted,fontWeight:'400'}}>(choose one)</Text></Text><View style={{flexDirection:'row',marginBottom:12}}>{(['3','4'] as const).map(v=>chip(v,v==='3'?'3rd year':'4th year',year===v,()=>setYear(v)))}</View><Field label="Graduation year" value={grad} onChangeText={setGrad} keyboardType="numeric" placeholder="e.g. 2027"/></>}
  <Field label="College email" value={email} onChangeText={setEmail} keyboardType="email-address"/><Field label="Password" value={password} onChangeText={setPassword} secureTextEntry/>
  {mode==='register'&&<Field label="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry/>}
  <Btn title={busy?'Please wait…':mode==='login'?'Sign in':'Create student account'} onPress={submit} disabled={busy}/>
  <TouchableOpacity onPress={()=>{setFeedback(null);setMode(mode==='login'?'register':'login');setConfirmPassword('');}} style={{padding:18,alignItems:'center'}}><Text style={{color:C.blue,fontWeight:'700'}}>{mode==='login'?"New to PlaceMate? Create a student account":"Already registered? Sign in"}</Text></TouchableOpacity>
 </Page>;
}
