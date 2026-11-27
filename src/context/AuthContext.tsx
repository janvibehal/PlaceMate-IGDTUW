import React,{createContext,useContext,useEffect,useState} from 'react';
import {onAuthStateChanged,User,getIdTokenResult} from 'firebase/auth';
import {doc,getDoc,onSnapshot} from 'firebase/firestore';
import {auth,db} from '../lib/firebase';
import {UserProfile} from '../types';
type Ctx={firebaseUser:User|null;profile:UserProfile|null;loading:boolean;isAdmin:boolean;refresh:()=>Promise<void>};
const Context=createContext<Ctx>({firebaseUser:null,profile:null,loading:true,isAdmin:false,refresh:async()=>{}});
export function AuthProvider({children}:{children:React.ReactNode}){
 const [firebaseUser,setFirebaseUser]=useState<User|null>(null);const [profile,setProfile]=useState<UserProfile|null>(null);const [isAdmin,setIsAdmin]=useState(false);const [loading,setLoading]=useState(true);
 const refresh=async()=>{const u=auth.currentUser;if(!u){setProfile(null);setIsAdmin(false);return;}const [snap,token]=await Promise.all([getDoc(doc(db,'users',u.uid)),getIdTokenResult(u,true)]);setProfile(snap.exists()?snap.data() as UserProfile:null);setIsAdmin(token.claims.admin===true);};
 useEffect(()=>{
  let stopProfile:(()=>void)|undefined;
  const stopAuth=onAuthStateChanged(auth,u=>{
   setFirebaseUser(u);if(stopProfile){stopProfile();stopProfile=undefined;}
   if(!u){setProfile(null);setIsAdmin(false);setLoading(false);return;}
   stopProfile=onSnapshot(doc(db,'users',u.uid),async snap=>{
    setProfile(snap.exists()?snap.data() as UserProfile:null);
    try{const token=await getIdTokenResult(u,true);setIsAdmin(token.claims.admin===true);}catch(e){console.error('Could not refresh account claims',e);}
    setLoading(false);
   },error=>{console.error('Could not load profile',error);setProfile(null);setLoading(false);});
  });
  return()=>{stopAuth();if(stopProfile)stopProfile();};
 },[]);
 return <Context.Provider value={{firebaseUser,profile,loading,isAdmin,refresh}}>{children}</Context.Provider>;
}
export const useAuth=()=>useContext(Context);
