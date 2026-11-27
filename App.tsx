import React,{useState} from 'react';
import {SafeAreaView,Text,TouchableOpacity,View,Image,Platform} from 'react-native';
import {signOut} from 'firebase/auth';
import {StatusBar as ExpoStatusBar} from 'expo-status-bar';
import {AuthProvider,useAuth} from './src/context/AuthContext';
import {auth} from './src/lib/firebase';
import AuthScreen from './src/screens/AuthScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import CompaniesScreen from './src/screens/CompaniesScreen';
import CoordinatorScreen from './src/screens/CoordinatorScreen';
import TrackerScreen from './src/screens/TrackerScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import AdminScreen from './src/screens/AdminScreen';
import {Loading,C} from './src/components/UI';

function Main(){
 const {firebaseUser,profile,loading,isAdmin}=useAuth();
 const [tab,setTab]=useState('Companies');
 if(loading)return <Loading/>;
 if(!firebaseUser||!profile)return <AuthScreen/>;
 const roles=profile.roles|| (profile.role?[profile.role]:['student']);
 const hasCoordinator=roles.includes('coordinator')&&profile.coordinatorApproved===true;
 const tabs=[{name:'Companies',icon:'◫'},{name:'Tracker',icon:'▤'},{name:'Alerts',icon:'◌'},{name:'Profile',icon:'○'},...(hasCoordinator?[{name:'T&P',icon:'▦'}]:[]),...(isAdmin?[{name:'Admin',icon:'⚙'}]:[])];
 const Screen=tab==='Companies'?CompaniesScreen:tab==='Tracker'?TrackerScreen:tab==='Alerts'?NotificationsScreen:tab==='Profile'?ProfileScreen:tab==='T&P'?CoordinatorScreen:AdminScreen;
 const logout=async()=>{try{await signOut(auth);setTab('Companies');}catch(e){console.error('Sign out failed',e);}};
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <ExpoStatusBar style="dark"/>
  <View style={{paddingHorizontal:20,paddingVertical:13,backgroundColor:C.white,borderBottomWidth:1,borderBottomColor:C.line,flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:11}}>
    <Image source={require('./logo.png')} style={{width:40,height:40,resizeMode:'contain'}}/>
    <View><Text style={{fontSize:21,fontWeight:'800',letterSpacing:-.5,color:C.navy}}>PlaceMate</Text><Text style={{fontSize:11,color:C.muted,marginTop:2}}>{profile.name} · {isAdmin?'Admin':hasCoordinator?'Student + Coordinator':'Student'}</Text></View>
   </View>
   <TouchableOpacity onPress={logout} activeOpacity={.7} style={{paddingVertical:9,paddingHorizontal:13,borderRadius:13,backgroundColor:'#EEF2EE'}}><Text style={{color:C.blue,fontWeight:'750'}}>Sign out</Text></TouchableOpacity>
  </View>
  <View style={{flex:1}}><Screen/></View>
  <View style={{flexDirection:'row',backgroundColor:C.white,borderTopWidth:1,borderTopColor:C.line,paddingTop:9,paddingBottom:Platform.OS==='ios'?5:9}}>
   {tabs.map(t=><TouchableOpacity key={t.name} onPress={()=>setTab(t.name)} style={{flex:1,alignItems:'center',paddingVertical:5}}><Text style={{fontSize:19,color:tab===t.name?C.blue:C.muted}}>{t.icon}</Text><Text style={{fontSize:10,fontWeight:tab===t.name?'800':'600',color:tab===t.name?C.blue:C.muted,marginTop:3}}>{t.name}</Text></TouchableOpacity>)}
  </View>
 </SafeAreaView>;
}
export default function App(){return <AuthProvider><Main/></AuthProvider>}
