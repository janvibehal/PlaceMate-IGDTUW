import React,{createContext,useContext,useEffect,useState} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc,getDoc } from 'firebase/firestore';
import { auth,db } from '../lib/firebase';
import { UserProfile } from '../types';
type Ctx={firebaseUser:User|null;profile:UserProfile|null;loading:boolean;refresh:()=>Promise<void>};
const Context=createContext<Ctx>({firebaseUser:null,profile:null,loading:true,refresh:async()=>{}});
export function AuthProvider({children}:{children:React.ReactNode}){
 const [firebaseUser,setFirebaseUser]=useState<User|null>(null);const [profile,setProfile]=useState<UserProfile|null>(null);const [loading,setLoading]=useState(true);
 const refresh=async()=>{if(!auth.currentUser){setProfile(null);return;}const snap=await getDoc(doc(db,'users',auth.currentUser.uid));setProfile(snap.exists()?snap.data() as UserProfile:null);};
 useEffect(()=>onAuthStateChanged(auth,async u=>{setFirebaseUser(u);if(u){try{const snap=await getDoc(doc(db,'users',u.uid));setProfile(snap.exists()?snap.data() as UserProfile:null);}catch{setProfile(null);}}else setProfile(null);setLoading(false);}),[]);
 return <Context.Provider value={{firebaseUser,profile,loading,refresh}}>{children}</Context.Provider>;
}
export const useAuth=()=>useContext(Context);
