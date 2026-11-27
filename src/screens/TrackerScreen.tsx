import React,{useEffect,useState} from 'react';
import {Text,View} from 'react-native';
import {collection,onSnapshot,query,where} from 'firebase/firestore';
import {db} from '../lib/firebase';
import {useAuth} from '../context/AuthContext';
import {Card,Heading,Page,Pill,C} from '../components/UI';
export default function TrackerScreen(){const {profile}=useAuth();const [items,setItems]=useState<any[]>([]);useEffect(()=>{if(!profile)return;return onSnapshot(query(collection(db,'applications'),where('userId','==',profile.uid)),s=>setItems(s.docs.map(d=>d.data())));},[profile?.uid]);return <Page><Heading sub="Your application progress, updated by the T&P Cell.">My applications</Heading>{items.length===0?<Card><Text style={{color:C.muted}}>No applications yet. Add a company from the Visiting Companies tab to start tracking it.</Text></Card>:items.map(a=><Card key={a.id}><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={{fontSize:17,fontWeight:'900',color:C.navy,flex:1}}>{a.companyName}</Text><Pill text={a.status} color={a.status==='Selected'?C.green:a.status==='Rejected'?C.red:C.blue}/></View><Text style={{color:C.muted,marginTop:5}}>{a.jobTitle}</Text></Card>)}</Page>}
