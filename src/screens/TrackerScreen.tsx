import React,{useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,Text,View} from 'react-native';
import {collection,onSnapshot,query,where} from 'firebase/firestore';
import {db} from '../lib/firebase';
import {useAuth} from '../context/AuthContext';
import {watchDrives} from '../lib/data';
import {isEligible} from '../lib/helpers';
import {Drive} from '../types';
import {Card,Heading,Page,Pill,C} from '../components/UI';

export default function TrackerScreen(){
 const {profile}=useAuth();
 const [items,setItems]=useState<any[]>([]);
 const [drives,setDrives]=useState<Drive[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 useEffect(()=>{
  if(!profile?.uid){setItems([]);setLoading(false);return;}
  setLoading(true);
  return onSnapshot(query(collection(db,'applications'),where('userId','==',profile.uid)),s=>{setItems(s.docs.map(d=>d.data()));setLoading(false);setError('');},e=>{setLoading(false);setError(e.message||'Could not load applications.');});
 },[profile?.uid]);
 useEffect(()=>watchDrives(setDrives,e=>setError(e.message||'Could not load drives.')),[]);
 const driveById=useMemo(()=>new Map(drives.map(d=>[d.id,d])),[drives]);
 const myApplications=items.filter(a=>{
  const drive=driveById.get(a.driveId);
  // Do not display stale/invalid applications for a drive the student is no longer eligible for.
  return a.status!=='Withdrawn' && drive && isEligible(profile!,drive).eligible;
 });
 return <Page>
  <Heading sub="Only companies you have applied to are shown here.">My tracker</Heading>
  {loading?<Card><ActivityIndicator color={C.blue}/><Text style={{color:C.muted,textAlign:'center',marginTop:8}}>Loading applications…</Text></Card>:error?<Card><Text style={{color:C.red}}>{error}</Text></Card>:myApplications.length===0?<Card><Text style={{color:C.muted}}>You haven't applied to any eligible company drives yet. Apply to an eligible drive to see it here.</Text></Card>:myApplications.map(a=><Card key={a.id} style={a.status==='Applied'?{backgroundColor:'#EAF6EC',borderColor:'#BFE2C7'}:undefined}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8}}><Text style={{fontSize:17,fontWeight:'900',color:C.navy,flex:1}}>{a.companyName}</Text><Pill text={a.status} color={a.status==='Selected'?C.green:a.status==='Rejected'?C.red:C.blue}/></View>
   <Text style={{color:C.muted,marginTop:5}}>{a.jobTitle}</Text>
  </Card>)}
 </Page>;
}
