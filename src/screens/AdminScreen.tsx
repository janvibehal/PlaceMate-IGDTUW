import React,{useEffect,useState} from 'react';
import {Alert,Text,View} from 'react-native';
import {collection,onSnapshot,orderBy,query} from 'firebase/firestore';
import {httpsCallable} from 'firebase/functions';
import {db,functions} from '../lib/firebase';
import {useAuth} from '../context/AuthContext';
import {Btn,Card,Heading,Page,C,Pill} from '../components/UI';

type Request={id:string;uid:string;name:string;email:string;enrollmentNo:string;branch:string;graduationYear:number;status:string;createdAt?:any};
type Student={uid:string;name:string;email:string;enrollmentNo:string;branch:string;roles?:string[];coordinatorApproved?:boolean};
export default function AdminScreen(){
 const {isAdmin}=useAuth();const [requests,setRequests]=useState<Request[]>([]);const [students,setStudents]=useState<Student[]>([]);const [busy,setBusy]=useState('');
 useEffect(()=>{if(!isAdmin)return;const a=onSnapshot(query(collection(db,'coordinatorRequests'),orderBy('createdAt','desc')),s=>setRequests(s.docs.map(d=>({id:d.id,...d.data()} as Request))));const b=onSnapshot(collection(db,'users'),s=>setStudents(s.docs.map(d=>d.data() as Student)));return()=>{a();b();};},[isAdmin]);
 if(!isAdmin)return <Page><Heading>Admin</Heading><Card><Text style={{color:C.muted}}>You do not have administrator access.</Text></Card></Page>;
 const action=async(uid:string,decision:'approve'|'reject')=>{
  try{setBusy(uid);const fn=httpsCallable(functions,'reviewCoordinatorRequest');await fn({uid,decision});Alert.alert('Updated',decision==='approve'?'Coordinator access granted.':'Request rejected.');}
  catch(e:any){Alert.alert('Could not update request',e.message||'Try again.');}finally{setBusy('');}
 };
 const toggle=async(uid:string,enabled:boolean)=>{
  try{setBusy(uid);const fn=httpsCallable(functions,'setCoordinatorRole');await fn({uid,enabled});Alert.alert('Updated',enabled?'Coordinator role granted.':'Coordinator role revoked.');}
  catch(e:any){Alert.alert('Could not update role',e.message||'Try again.');}finally{setBusy('');}
 };
 const pending=requests.filter(r=>r.status==='pending');
 const active=students.filter(s=>(s.roles||[]).includes('coordinator')&&s.coordinatorApproved);
 return <Page>
  <Heading sub="Review access requests and manage role assignments.">Admin console</Heading>
  <View style={{flexDirection:'row',gap:10,marginBottom:14}}><View style={{flex:1}}><Card><Text style={{fontSize:24,fontWeight:'900',color:C.navy}}>{pending.length}</Text><Text style={{fontSize:12,color:C.muted}}>Pending requests</Text></Card></View><View style={{flex:1}}><Card><Text style={{fontSize:24,fontWeight:'900',color:C.navy}}>{active.length}</Text><Text style={{fontSize:12,color:C.muted}}>Active coordinators</Text></Card></View></View>
  <Heading sub="Approve or reject student requests.">Pending requests</Heading>
  {pending.length===0?<Card><Text style={{color:C.muted}}>No pending coordinator requests.</Text></Card>:pending.map(r=><Card key={r.id}><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={{fontWeight:'900',fontSize:16,color:C.navy,flex:1}}>{r.name}</Text><Pill text="Pending" color="#B7791F"/></View><Text style={{color:C.muted,marginTop:6}}>{r.email}</Text><Text style={{color:C.muted,marginTop:3}}>{r.enrollmentNo} · {r.branch} · Class of {r.graduationYear}</Text><View style={{flexDirection:'row',gap:8,marginTop:12}}><View style={{flex:1}}><Btn title={busy===r.uid?'Wait…':'Approve'} onPress={()=>action(r.uid,'approve')} disabled={!!busy}/></View><View style={{flex:1}}><Btn title="Reject" secondary onPress={()=>action(r.uid,'reject')} disabled={!!busy}/></View></View></Card>)}
  <Heading sub="Admin can grant access directly to any existing student.">Manage student roles</Heading>
  {students.filter(s=>s.uid).map(s=>{const enabled=(s.roles||[]).includes('coordinator')&&s.coordinatorApproved===true;return <Card key={s.uid}><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={{fontWeight:'800',color:C.navy,flex:1}}>{s.name||'Student'}</Text><Pill text={enabled?'Coordinator':'Student'} color={enabled?C.green:C.blue}/></View><Text style={{color:C.muted,marginTop:5}}>{s.email} · {s.enrollmentNo}</Text><Text style={{color:C.muted,marginTop:3}}>{s.branch}</Text><View style={{marginTop:10}}><Btn title={busy===s.uid?'Please wait…':enabled?'Revoke coordinator role':'Grant coordinator role'} secondary={!enabled} disabled={!!busy} onPress={()=>toggle(s.uid,!enabled)}/></View></Card>;})}
 </Page>;
}
