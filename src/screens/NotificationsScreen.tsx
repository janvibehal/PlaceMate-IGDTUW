import React,{useEffect,useState} from 'react';
import {ActivityIndicator,Text} from 'react-native';
import {watchDrives} from '../lib/data';
import {Drive} from '../types';
import {Card,Heading,Page,C,Pill} from '../components/UI';

const formatDate=(value:any)=>{
 const date=value?.toDate?.();
 return date?date.toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}):'Recently posted';
};

export default function NotificationsScreen(){
 const [drives,setDrives]=useState<Drive[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 useEffect(()=>watchDrives(items=>{
  setDrives([...items].sort((a:any,b:any)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)));
  setLoading(false);setError('');
 },e=>{setLoading(false);setError(e.message||'Could not load drive announcements.');}),[]);
 return <Page>
  <Heading sub="Every published company drive appears here for all signed-in accounts.">Alerts</Heading>
  {loading?<Card><ActivityIndicator color={C.blue}/><Text style={{color:C.muted,textAlign:'center',marginTop:8}}>Loading announcements…</Text></Card>
  :error?<Card><Text style={{color:C.red,fontWeight:'800'}}>Alerts unavailable</Text><Text style={{color:C.muted,marginTop:5}}>{error}</Text></Card>
  :drives.length===0?<Card><Text style={{color:C.muted,lineHeight:21}}>No company announcements yet. New drives will appear here automatically.</Text></Card>
  :drives.map(d=><Card key={d.id}>
   <Text style={{fontWeight:'900',fontSize:15,color:C.navy}}>New company drive published</Text>
   <Text style={{fontWeight:'800',fontSize:16,color:C.blue,marginTop:7}}>{d.companyName}</Text>
   <Text style={{color:C.muted,marginTop:3}}>{d.jobTitle}</Text>
   <Text style={{color:C.muted,fontSize:11,marginTop:8}}>{formatDate(d.createdAt)}</Text>
   <Pill text="LIVE" color={C.green}/>
  </Card>)}
 </Page>;
}
