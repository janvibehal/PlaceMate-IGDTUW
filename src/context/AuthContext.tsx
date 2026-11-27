import React,{createContext,useContext,useEffect,useState} from 'react';
import {onAuthStateChanged,User} from 'firebase/auth';
import {doc,getDoc,onSnapshot} from 'firebase/firestore';
import {auth,db} from '../lib/firebase';
import {UserProfile} from '../types';
type Ctx={firebaseUser:User|null;profile:UserProfile|null;loading:boolean;refresh:()=>Promise<void>};
const Context=createContext<Ctx>({firebaseUser:null,profile:null,loading:true,refresh:async()=>{}});
export function AuthProvider({children}:{children:React.ReactNode}){
 const [firebaseUser,setFirebaseUser]=useState<User|null>(null);
 const [profile,setProfile]=useState<UserProfile|null>(null);
 const [loading,setLoading]=useState(true);
 useEffect(()=>{
  let stopProfile:(()=>void)|undefined;
  const stopAuth=onAuthStateChanged(auth,u=>{
   setFirebaseUser(u);
   if(stopProfile){stopProfile();stopProfile=undefined;}
   setProfile(null);setLoading(true);
   if(!u){setLoading(false);return;}
   stopProfile=onSnapshot(doc(db,'users',u.uid),snap=>{
    setProfile(snap.exists()?snap.data() as UserProfile:null);
    setLoading(false);
   },error=>{console.error('Could not load profile',error);setProfile(null);setLoading(false);});
  });
  return()=>{stopAuth();if(stopProfile)stopProfile();};
 },[]);
 const refresh=async()=>{const u=auth.currentUser;if(!u)return;const snap=await getDoc(doc(db,'users',u.uid));setProfile(snap.exists()?snap.data() as UserProfile:null);};
 return <Context.Provider value={{firebaseUser,profile,loading,refresh}}>{children}</Context.Provider>;
}
export const useAuth=()=>useContext(Context);
