import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Alert, Text, View} from 'react-native';
import {useAuth} from '../context/AuthContext';
import {watchDrives, watchMyApplications, setApplicationStatus} from '../lib/data';
import {isEligible} from '../lib/helpers';
import {Drive} from '../types';
import {Btn, Card, Heading, Page, Pill, C} from '../components/UI';

const postedAt = (value:any) => {
  const date = value?.toDate?.() || (value instanceof Date ? value : null);
  return date ? `Posted ${date.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}` : 'Recently posted';
};

export default function CompaniesScreen() {
  const {profile} = useAuth();
  const accountRoles = profile?.roles || (profile?.role ? [profile.role] : ['student']);
  // Coordinator accounts retain their student role; only true admins cannot apply.
  const canApply = !!profile && accountRoles.includes('student');
  const [drives,setDrives] = useState<Drive[]>([]);
  const [applications,setApplications] = useState<any[]>([]);
  const [filter,setFilter] = useState<'all'|'eligible'|'not'>('all');
  const [loading,setLoading] = useState(true);
  const [applicationsLoading,setApplicationsLoading] = useState(true);
  const [error,setError] = useState('');
  const [applyingId,setApplyingId] = useState<string|null>(null);
  const [optimisticApplied,setOptimisticApplied] = useState<Set<string>>(new Set());

  useEffect(() => watchDrives(items => {
    setDrives([...items].sort((a:any,b:any)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)));
    setLoading(false); setError('');
  }, e => {setLoading(false);setError(e.message||'Could not load company drives.');}), []);

  useEffect(() => {
    if (!profile?.uid) {setApplications([]);setApplicationsLoading(false);return;}
    setApplicationsLoading(true);
    return watchMyApplications(profile.uid, items => {
      setApplications(items);setApplicationsLoading(false);
    }, e => {setApplicationsLoading(false);setError(e.message||'Could not load your applications.');});
  }, [profile?.uid]);

  const appliedIds = useMemo(() => new Set([
    ...applications.filter(a=>a.status==='Applied').map(a=>a.driveId),
    ...optimisticApplied,
  ]), [applications,optimisticApplied]);

  if (!profile) return null;

  const visible = drives.filter(d => {
    const eligible = isEligible(profile,d).eligible;
    return filter==='all' || (filter==='eligible'?eligible:!eligible);
  });

  const apply = async (drive:Drive) => {
    const eligibility = isEligible(profile,drive);
    if (!eligibility.eligible) {
      Alert.alert('Not eligible',eligibility.reasons.join('\n'));
      return;
    }
    if (appliedIds.has(drive.id) || applyingId) return;
    setApplyingId(drive.id);
    setOptimisticApplied(prev=>new Set(prev).add(drive.id));
    try {
      const created = await setApplicationStatus(profile.uid,drive,'Applied');
      if (!created) {
        setOptimisticApplied(prev=>{const next=new Set(prev);next.delete(drive.id);return next;});
        Alert.alert('Already applied','This company is already in your Tracker.');
        return;
      }
      Alert.alert('Applied successfully',`${drive.companyName} is now in your Tracker.`);
    } catch (e:any) {
      setOptimisticApplied(prev=>{const next=new Set(prev);next.delete(drive.id);return next;});
      Alert.alert('Could not apply',e?.message||'Please try again.');
    } finally {setApplyingId(null);}
  };

  return <Page>
    <Heading sub="Explore the latest opportunities shared by your Training & Placement team.">Company drives</Heading>
    <View style={{flexDirection:'row',gap:7,marginBottom:14}}>
      {(['all','eligible','not'] as const).map(f=><View key={f} style={{flex:1}}><Btn title={f==='all'?'All':f==='eligible'?'Eligible':'Not eligible'} secondary={filter!==f} onPress={()=>setFilter(f)}/></View>)}
    </View>
    {loading||applicationsLoading ? <Card><ActivityIndicator color={C.blue}/><Text style={{color:C.muted,textAlign:'center',marginTop:8}}>Loading company drives…</Text></Card>
    : error ? <Card><Text style={{color:C.red,fontWeight:'800'}}>Could not load drives</Text><Text style={{color:C.muted,marginTop:5}}>{error}</Text></Card>
    : visible.length===0 ? <Card><Text style={{fontSize:15,fontWeight:'800',color:C.navy}}>{drives.length===0?'No company drives posted yet':'No drives match this filter'}</Text><Text style={{color:C.muted,marginTop:5,lineHeight:20}}>New opportunities will appear here when published.</Text></Card>
    : visible.map(d=>{
      const eligibility = isEligible(profile,d);
      // Eligibility takes precedence over any stale application record.
      const isApplied = eligibility.eligible && appliedIds.has(d.id);
      const isApplying = applyingId===d.id;
      const ineligibleStyle = !eligibility.eligible;
      return <Card key={d.id} style={isApplied?{backgroundColor:'#EAF6EC',borderColor:'#BFE2C7'}:ineligibleStyle?{backgroundColor:'#ECEFEC',borderColor:'#D9DED9'}:undefined}>
        <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',gap:8}}>
          <Text style={{fontSize:18,fontWeight:'900',color:C.navy,flex:1}}>{d.companyName||'Company drive'}</Text>
          <Pill text={isApplied?'Applied':eligibility.eligible?'Eligible':'Not eligible'} color={isApplied||eligibility.eligible?C.green:C.muted}/>
        </View>
        <Text style={{fontWeight:'700',color:C.blue,marginTop:5}}>{d.jobTitle||'Role details to be announced'}</Text>
        <Text style={{color:C.muted,fontSize:11,marginTop:5}}>{postedAt(d.createdAt)}</Text>
        <Text style={{color:C.muted,marginTop:8}}>{d.offerType||'Offer type not specified'} · {d.batch?.length?`${d.batch.join(' & ')} year`:'Batch not specified'}</Text>
        <Text style={{color:C.muted,marginTop:5}}>{d.minCgpa!==undefined?`Minimum CGPA: ${Number(d.minCgpa).toFixed(2)}`:'No CGPA cutoff specified'} · {d.deadline?`Apply by: ${d.deadline}`:'No deadline specified'}</Text>
        {!eligibility.eligible&&<View style={{backgroundColor:'#E0E4E0',padding:10,borderRadius:9,marginTop:10}}><Text style={{fontWeight:'700',color:'#657067'}}>Eligibility criteria not met</Text>{eligibility.reasons.map(reason=><Text key={reason} style={{color:'#657067',fontSize:12,marginTop:3}}>• {reason}</Text>)}</View>}
        {!!d.rounds?.length&&<><Text style={{fontWeight:'800',color:C.navy,marginTop:12}}>Recruitment process</Text>{d.rounds.map((round,index)=><Text key={round.id} style={{color:C.muted,fontSize:12,marginTop:5}}>{index+1}. {round.name||'Round'}{round.date?` · ${round.date}`:''}{round.time?` · ${round.time}`:''}{round.mode?` · ${round.mode}`:''}{round.venue?` · ${round.venue}`:''}</Text>)}</>}
        {canApply && <Btn title={isApplied?'Applied ✓':isApplying?'Applying…':'Apply'} onPress={()=>apply(d)} disabled={!eligibility.eligible||isApplied||isApplying} secondary={!eligibility.eligible||isApplied}/>}
      </Card>;
    })}
  </Page>;
}
