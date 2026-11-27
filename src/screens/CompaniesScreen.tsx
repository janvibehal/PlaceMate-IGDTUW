import React,{useEffect,useState} from 'react';
import {Alert,Text,View} from 'react-native';
import {doc,getDoc,setDoc,serverTimestamp} from 'firebase/firestore';
import {db} from '../lib/firebase';
import {useAuth} from '../context/AuthContext';
import {watchDrives,setApplicationStatus} from '../lib/data';
import {isEligible} from '../lib/helpers';
import {Drive} from '../types';
import {Btn,Card,Heading,Page,Pill,C} from '../components/UI';
export default function CompaniesScreen(){const {profile}=useAuth();const [drives,setDrives]=useState<Drive[]>([]);const [filter,setFilter]=useState<'all'|'eligible'|'not'>('all');useEffect(()=>watchDrives(setDrives),[]);if(!profile)return null;
 const visible=drives.filter(d=>filter==='all'||(filter==='eligible'?isEligible(profile,d).eligible:!isEligible(profile,d).eligible));
 const apply=async(d:Drive)=>{try{await setApplicationStatus(profile.uid,d,'Interested');Alert.alert('Saved','Added to your application tracker.');}catch(e:any){Alert.alert('Error',e.message);}};
 return <Page><Heading sub="Explore recruitment drives and check your eligibility.">Visiting companies</Heading><View style={{flexDirection:'row',gap:7,marginBottom:14}}>{(['all','eligible','not'] as const).map(f=><View key={f} style={{flex:1}}><Btn title={f==='all'?'All':f==='eligible'?'Eligible':'Not eligible'} secondary={filter!==f} onPress={()=>setFilter(f)}/></View>)}</View>{visible.length===0?<Card><Text style={{color:C.muted}}>No published companies in this section yet.</Text></Card>:visible.map(d=>{const result=isEligible(profile,d);return <Card key={d.id}><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={{fontSize:18,fontWeight:'900',color:C.navy,flex:1}}>{d.companyName}</Text><Pill text={result.eligible?'Eligible':'Not eligible'} color={result.eligible?C.green:C.red}/></View><Text style={{fontWeight:'700',color:C.blue,marginTop:5}}>{d.jobTitle}</Text><Text style={{color:C.muted,marginTop:7}}>{d.offerType} · {d.batch.join(' & ')} year</Text><Text style={{color:C.muted,marginTop:5}}>Minimum CGPA: {d.minCgpa.toFixed(2)} · Apply by: {d.deadline}</Text>{!result.eligible&&<View style={{backgroundColor:'#FFF1F0',padding:10,borderRadius:9,marginTop:10}}><Text style={{fontWeight:'700',color:C.red}}>Why you are not eligible</Text>{result.reasons.map(r=><Text key={r} style={{color:C.red,fontSize:12,marginTop:3}}>• {r}</Text>)}</View>}<Text style={{fontWeight:'800',color:C.navy,marginTop:12}}>Recruitment process</Text>{d.rounds?.map((r,i)=><Text key={r.id} style={{color:C.muted,fontSize:12,marginTop:5}}>{i+1}. {r.name} · {r.date} {r.time} · {r.mode} · {r.venue}</Text>)}<Btn title="Add to my tracker" onPress={()=>apply(d)} secondary/></Card>})}</Page>;
}
