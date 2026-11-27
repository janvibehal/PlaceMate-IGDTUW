import React,{useEffect,useState} from 'react';
import {Text,TouchableOpacity} from 'react-native';
import {collection,onSnapshot,query,where,doc,updateDoc} from 'firebase/firestore';
import {db} from '../lib/firebase';
import {useAuth} from '../context/AuthContext';
import {Card,Heading,Page,C} from '../components/UI';
export default function NotificationsScreen(){const {profile}=useAuth();const [items,setItems]=useState<any[]>([]);useEffect(()=>{if(!profile)return;return onSnapshot(query(collection(db,'notifications'),where('userId','==',profile.uid)),s=>setItems(s.docs.map(d=>d.data()).sort((a:any,b:any)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0))));},[profile?.uid]);return <Page><Heading sub="Updates about recruitment drives you qualify for.">Notifications</Heading>{items.length===0?<Card><Text style={{color:C.muted}}>You're all caught up. Eligible company announcements will appear here.</Text></Card>:items.map(n=><TouchableOpacity key={n.id} onPress={()=>updateDoc(doc(db,'notifications',n.id),{read:true})}><Card><Text style={{fontWeight:'900',color:C.navy}}>{n.title}</Text><Text style={{color:C.muted,marginTop:5}}>{n.body}</Text>{!n.read&&<Text style={{color:C.blue,fontWeight:'700',fontSize:11,marginTop:8}}>NEW · Tap to mark as read</Text>}</Card></TouchableOpacity>)}</Page>}
