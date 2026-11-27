import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Text, TouchableOpacity, View} from 'react-native';
import {useAuth} from '../context/AuthContext';
import {createDriveAndNotify, watchDrives, deleteDriveAndRelatedData} from '../lib/data';
import {Drive, ProcessRound} from '../types';
import {newId} from '../lib/helpers';
import {Btn, Card, Field, Heading, Page, C, Pill} from '../components/UI';
import DateTimeField from '../components/DateTimeField';

const offerTypes = ['FTE', '6-month Internship + PPO', '6-month Internship + FTE', '2-month Internship', '3-month Internship'];
const formatPosted = (value: any) => {
  const date = value?.toDate?.() || (value instanceof Date ? value : null);
  return date ? `Posted ${date.toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'})} · ${date.toLocaleTimeString('en-IN', {hour:'numeric', minute:'2-digit'})}` : 'Just published';
};

export default function CoordinatorScreen() {
  const {profile} = useAuth();
  const [company, setCompany] = useState('');
  const [job, setJob] = useState('');
  const [minCgpa, setMinCgpa] = useState('');
  const [deadline, setDeadline] = useState('');
  const [batch, setBatch] = useState<('3rd'|'4th')[]>([]);
  const [offer, setOffer] = useState('');
  const [activeAllowed, setActiveAllowed] = useState<boolean|undefined>();
  const [deadAllowed, setDeadAllowed] = useState<boolean|undefined>();
  const [rounds, setRounds] = useState<ProcessRound[]>([]);
  const [drives, setDrives] = useState<Drive[]>([]);
  const [publishedExpanded, setPublishedExpanded] = useState(false);
  const [deletingId, setDeletingId] = useState<string|null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string|null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [loadingDrives, setLoadingDrives] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState<{kind:'success'|'error';title:string;message:string}|null>(null);

  const canCoordinate = !!profile && (profile.roles?.includes('coordinator') || profile.role === 'coordinator') && profile.coordinatorApproved === true;

  useEffect(() => {
    if (!canCoordinate) return;
    const stopDrives = watchDrives(items => {
      setDrives([...items].sort((a:any,b:any)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)));
      setLoadingDrives(false);
      setLoadError('');
    }, error => {
      setLoadingDrives(false);
      setLoadError(error.message || 'Could not load published drives.');
    });
    return () => { stopDrives(); };
  }, [profile?.uid, canCoordinate]);

  const reset = () => {
    setCompany(''); setJob(''); setMinCgpa(''); setDeadline(''); setBatch([]);
    setOffer(''); setActiveAllowed(undefined); setDeadAllowed(undefined); setRounds([]);
  };
  const addRound = () => setRounds(previous => [...previous, {id:newId(), name:'', date:'', time:'', venue:'', mode:undefined}]);
  const updateRound = (id:string, key:keyof ProcessRound, value:any) => setRounds(previous => previous.map(round => round.id === id ? {...round, [key]:value} : round));

  const publish = async () => {
    if (publishing) return;
    setPublishing(true);
    setFeedback(null);
    const companyName = company.trim() || 'Company drive';
    const jobTitle = job.trim() || 'Role details to be announced';
    const drive: Omit<Drive,'id'> = {
      companyName, jobTitle, batch, offerType:offer || undefined,
      minCgpa:minCgpa.trim()==='' ? undefined : Number(minCgpa),
      activeBacklogsAllowed:activeAllowed, deadBacklogsAllowed:deadAllowed,
      deadline:deadline || undefined, rounds, published:true, createdBy:profile!.uid,
    };
    try {
      const result = await createDriveAndNotify(drive);
      const id = result.id;
      setFeedback({kind:'success', title:'Drive published successfully', message: `${companyName} is now live in Companies and Alerts for every signed-in account.`});
      setFormOpen(false);
      reset();
      setPublishedExpanded(true);
      // The live Firestore listener will provide the canonical server record.
      setDrives(previous => previous.some(item=>item.id===id) ? previous : [{...drive,id,createdAt:new Date()} as Drive, ...previous]);
    } catch (error:any) {
      setFeedback({kind:'error', title:'Drive could not be published', message:error?.message || 'Check your connection and coordinator permissions, then try again.'});
    } finally {
      setPublishing(false);
    }
  };

  if (!profile) return null;
  if (!canCoordinate) return <Page><Heading sub="Your student account remains active while coordinator access is reviewed.">Coordinator access</Heading><Card><Text style={{color:C.muted,lineHeight:21}}>Your coordinator account is awaiting approval. The T&P workspace will appear here once access is approved.</Text></Card></Page>;

  return <Page>
    <View style={{marginBottom:20}}>
      <Pill text="TRAINING & PLACEMENT" color={C.green}/>
      <Heading sub="Publish and manage company opportunities.">Coordinator workspace</Heading>
    </View>

    {feedback && <View style={{backgroundColor:feedback.kind==='success'?'#EAF7EE':'#FFF0EF',borderColor:feedback.kind==='success'?'#B9E3C5':'#F2C5C1',borderWidth:1,borderRadius:16,padding:15,marginBottom:16}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Text style={{fontSize:18,color:feedback.kind==='success'?C.green:C.red,fontWeight:'900'}}>{feedback.kind==='success'?'✓':'!'}</Text><Text style={{fontSize:15,fontWeight:'800',color:feedback.kind==='success'?C.green:C.red,flex:1}}>{feedback.title}</Text><TouchableOpacity onPress={()=>setFeedback(null)}><Text style={{fontSize:18,color:C.muted}}>×</Text></TouchableOpacity></View>
      <Text style={{color:C.navy,lineHeight:20,marginTop:6}}>{feedback.message}</Text>
    </View>}

    <>
      {!formOpen && <TouchableOpacity onPress={()=>{setFeedback(null);setFormOpen(true);}} activeOpacity={0.8} style={{backgroundColor:C.blue,borderRadius:17,padding:17,marginBottom:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <View><Text style={{color:'white',fontWeight:'800',fontSize:16}}>＋  Add a company drive</Text><Text style={{color:'#E4F2E3',fontSize:12,marginTop:4}}>Create a listing · all details optional</Text></View><Text style={{color:'white',fontSize:24}}>›</Text>
      </TouchableOpacity>}

      {formOpen && <Card>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:6}}><Text style={{fontSize:19,fontWeight:'900',color:C.navy}}>New company drive</Text><TouchableOpacity onPress={()=>setFormOpen(false)}><Text style={{color:C.muted,fontSize:14,fontWeight:'700'}}>Close ×</Text></TouchableOpacity></View>
        <Text style={{color:C.muted,fontSize:12,lineHeight:18,marginBottom:15}}>Publish with just a company name, or leave fields empty and add details later. Nothing is preselected.</Text>
        <Field label="Company name" value={company} onChangeText={setCompany} placeholder="e.g. Microsoft"/>
        <Field label="Job title" value={job} onChangeText={setJob} placeholder="e.g. Software Engineer"/>
        <Text style={labelStyle}>Offer type <Text style={{color:C.muted,fontWeight:'400'}}>(optional)</Text></Text>
        <View style={chipWrap}>{offerTypes.map(item=><TouchableOpacity key={item} onPress={()=>setOffer(offer===item?'':item)} style={[chip,offer===item&&chipSelected]}><Text style={[chipText,offer===item&&chipTextSelected]}>{item}</Text></TouchableOpacity>)}</View>
        <Text style={labelStyle}>Eligible batch <Text style={{color:C.muted,fontWeight:'400'}}>(optional)</Text></Text>
        <View style={chipWrap}>{(['3rd','4th'] as const).map(item=><TouchableOpacity key={item} onPress={()=>setBatch(previous=>previous.includes(item)?previous.filter(x=>x!==item):[...previous,item])} style={[chip,batch.includes(item)&&chipSelected]}><Text style={[chipText,batch.includes(item)&&chipTextSelected]}>{item} year</Text></TouchableOpacity>)}</View>
        <Field label="Minimum CGPA (optional)" value={minCgpa} onChangeText={value=>setMinCgpa(value.replace(/[^0-9.]/g,''))} keyboardType="decimal-pad" placeholder="e.g. 7.50"/>
        <Text style={labelStyle}>Backlog criteria <Text style={{color:C.muted,fontWeight:'400'}}>(optional)</Text></Text>
        <View style={{marginBottom:10}}>{(['Active','Dead'] as const).map(kind=>{const value=kind==='Active'?activeAllowed:deadAllowed;const setter=kind==='Active'?setActiveAllowed:setDeadAllowed;return <View key={kind} style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10}}><Text style={{color:C.navy,fontWeight:'600'}}>{kind} backlogs</Text><View style={{flexDirection:'row',gap:6}}>{([{label:'Allowed',value:true},{label:'Not allowed',value:false}] as const).map(option=><TouchableOpacity key={option.label} onPress={()=>setter(value===option.value?undefined:option.value)} style={[chip,{marginBottom:0},value===option.value&&chipSelected]}><Text style={[chipText,value===option.value&&chipTextSelected]}>{option.label}</Text></TouchableOpacity>)}</View></View>;})}</View>
        <DateTimeField label="Application deadline (optional)" value={deadline} onChange={setDeadline} mode="date"/>
        <View style={{backgroundColor:'#F5F7F5',padding:12,borderRadius:12,marginTop:2}}><Text style={{color:C.muted,fontSize:12,lineHeight:18}}>JD PDF upload is unavailable on the Firebase Spark plan. You can still publish the drive without a PDF.</Text></View>
        <View style={{height:1,backgroundColor:C.line,marginVertical:17}}/>
        <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:10}}><Text style={{fontSize:16,fontWeight:'800',color:C.navy}}>Recruitment rounds</Text><Pill text={`${rounds.length} added`}/></View>
        {rounds.map((round,index)=><View key={round.id} style={{borderWidth:1,borderColor:C.line,borderRadius:14,padding:12,marginBottom:12}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:10}}><Text style={{fontWeight:'800',color:C.navy}}>Round {index+1}</Text><TouchableOpacity onPress={()=>setRounds(previous=>previous.filter(item=>item.id!==round.id))} style={{padding:5}}><Text style={{fontSize:19,color:C.red}}>⌫</Text></TouchableOpacity></View>
          <Field label="Round name (optional)" value={round.name} onChangeText={value=>updateRound(round.id,'name',value)} placeholder="e.g. Technical interview"/>
          <DateTimeField label="Round date (optional)" value={round.date} onChange={value=>updateRound(round.id,'date',value)} mode="date"/>
          <DateTimeField label="Round time (optional)" value={round.time} onChange={value=>updateRound(round.id,'time',value)} mode="time"/>
          <Field label="Venue / meeting link (optional)" value={round.venue} onChangeText={value=>updateRound(round.id,'venue',value)} placeholder="Add location or link"/>
          <View style={chipWrap}>{(['Online','Offline','Hybrid'] as const).map(mode=><TouchableOpacity key={mode} onPress={()=>updateRound(round.id,'mode',round.mode===mode?undefined:mode)} style={[chip,round.mode===mode&&chipSelected]}><Text style={[chipText,round.mode===mode&&chipTextSelected]}>{mode}</Text></TouchableOpacity>)}</View>
        </View>)}
        <Btn title="＋ Add recruitment round" onPress={addRound} secondary/>
        <Btn title={publishing?'Publishing drive…':'Publish drive'} onPress={publish} disabled={publishing}/>
        {publishing&&<View style={{alignItems:'center',marginTop:12}}><ActivityIndicator color={C.blue}/><Text style={{color:C.muted,fontSize:12,marginTop:6}}>Saving your drive…</Text></View>}
      </Card>}

      <TouchableOpacity
        onPress={() => setPublishedExpanded(value => !value)}
        activeOpacity={0.8}
        style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:5,marginBottom:12,padding:15,backgroundColor:'#EEF4EE',borderRadius:15}}
      >
        <View>
          <Text style={{fontSize:17,fontWeight:'900',color:C.navy}}>Published drives</Text>
          <Text style={{fontSize:12,color:C.muted,marginTop:3}}>{drives.length} live · Tap to {publishedExpanded?'collapse':'expand'}</Text>
        </View>
        <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
          <Pill text={`${drives.length}`} color={C.green}/>
          <Text style={{fontSize:20,color:C.blue,fontWeight:'800'}}>{publishedExpanded?'⌃':'⌄'}</Text>
        </View>
      </TouchableOpacity>

      {publishedExpanded && (loadingDrives ? <Card><ActivityIndicator color={C.blue}/><Text style={{color:C.muted,textAlign:'center',marginTop:8}}>Loading published drives…</Text></Card> : loadError ? <Card><Text style={{color:C.red,fontWeight:'700'}}>Could not load drives</Text><Text style={{color:C.muted,marginTop:5}}>{loadError}</Text></Card> : drives.length===0 ? <Card><Text style={{fontSize:15,fontWeight:'800',color:C.navy}}>No drives published yet</Text><Text style={{color:C.muted,marginTop:5,lineHeight:20}}>Your published company drives will appear here. Select “Add a company drive” to get started.</Text></Card> : drives.map(d=><Card key={d.id}>
        <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',gap:8}}><View style={{flex:1}}><Text style={{fontSize:17,fontWeight:'900',color:C.navy}}>{d.companyName||'Company drive'}</Text><Text style={{color:C.muted,marginTop:4}}>{d.jobTitle||'Role details to be announced'}</Text></View><Pill text="● Posted" color={C.green}/></View>
        <Text style={{fontSize:11,color:C.muted,marginTop:10}}>{formatPosted(d.createdAt)}</Text>
        <View style={{height:1,backgroundColor:C.line,marginVertical:11}}/>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{d.offerType&&<Pill text={d.offerType}/>}{d.minCgpa!==undefined&&<Pill text={`CGPA ${Number(d.minCgpa).toFixed(2)}`}/>}{d.deadline&&<Pill text={`Deadline ${d.deadline}`}/>}<Pill text={`${d.rounds?.length||0} rounds`}/></View>
        {confirmDeleteId===d.id ? <View style={{marginTop:14,padding:12,borderRadius:12,backgroundColor:'#FFF0EF',borderWidth:1,borderColor:'#F2C5C1'}}>
          <Text style={{color:C.red,fontWeight:'800'}}>Delete this drive permanently?</Text>
          <Text style={{color:C.muted,fontSize:12,lineHeight:18,marginTop:5}}>Its applications and alerts will also be deleted for every account.</Text>
          <View style={{flexDirection:'row',gap:8,marginTop:10}}>
            <View style={{flex:1}}><Btn title="Cancel" secondary onPress={()=>setConfirmDeleteId(null)} disabled={deletingId===d.id}/></View>
            <View style={{flex:1}}><Btn title={deletingId===d.id?'Deleting…':'Delete permanently'} onPress={async()=>{
              if(deletingId===d.id)return;
              setDeletingId(d.id);
              try {
                await deleteDriveAndRelatedData(d);
                setFeedback({kind:'success',title:'Drive deleted',message:`${d.companyName} and its linked applications and alerts have been deleted.`});
                setConfirmDeleteId(null);
              } catch(error:any) {
                setFeedback({kind:'error',title:'Drive could not be deleted',message:error?.message||'Please try again.'});
              } finally {setDeletingId(null);}
            }} disabled={deletingId===d.id}/></View>
          </View>
        </View> : <TouchableOpacity
          disabled={deletingId===d.id}
          onPress={() => setConfirmDeleteId(d.id)}
          style={{marginTop:14,paddingVertical:11,paddingHorizontal:13,borderRadius:11,backgroundColor:'#FFF0EF',alignItems:'center',opacity:deletingId===d.id?0.5:1}}
        >
          <Text style={{color:C.red,fontWeight:'800'}}>⌫  Delete published drive</Text>
        </TouchableOpacity>}
      </Card>))}
    </>
  </Page>;
}

const labelStyle = {fontWeight:'800' as const,color:C.navy,marginBottom:8};
const chipWrap = {flexDirection:'row' as const,flexWrap:'wrap' as const,gap:7,marginBottom:14};
const chip = {paddingVertical:9,paddingHorizontal:11,borderRadius:10,backgroundColor:'#EEF2EE' as const,marginBottom:2};
const chipSelected = {backgroundColor:C.blue};
const chipText = {fontSize:12,color:C.navy,fontWeight:'700' as const};
const chipTextSelected = {color:'white'};
