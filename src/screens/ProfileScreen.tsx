
import React, { useMemo, useRef, useState } from 'react';

import {
  Alert,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';

import {
  doc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { calculateCgpa } from '../lib/helpers';

import {
  Btn,
  Card,
  Field,
  Heading,
  Page,
  Pill,
  C,
} from '../components/UI';

const BRANCHES = [
  'CSE',
  'CSAI',
  'ECE',
  'ECAI',
  'IT',
  'AIML',
  'MAE',
  'MAC',
];

function getProfileCompletion(profile: any) {
  if (!profile) return 0;

  const missing: string[] = [];

  if (!profile.name?.trim()) missing.push('Full name');
  if (!profile.enrollmentNo?.trim()) missing.push('Enrollment number');
  if (!profile.email?.trim()) missing.push('College email');
  if (!profile.branch?.trim()) missing.push('Branch');

  if (
    profile.graduationYear === undefined ||
    profile.graduationYear === null ||
    profile.graduationYear === ''
  ) {
    missing.push('Graduation year');
  }

  const currentYear = Number(profile.currentYear);

  if (![3, 4].includes(currentYear)) {
    missing.push('Current academic year');
  }

  const validBacklog = (value: any) =>
    value !== undefined &&
    value !== null &&
    value !== '' &&
    Number.isInteger(Number(value)) &&
    Number(value) >= 0;

  if (!validBacklog(profile.activeBacklogs)) {
    missing.push('Active backlogs');
  }

  if (!validBacklog(profile.deadBacklogs)) {
    missing.push('Dead backlogs');
  }

  const maxSemester =
    currentYear === 3 ? 5 : currentYear === 4 ? 7 : 0;

  const semesters = Array.isArray(profile.semesters)
    ? profile.semesters
    : [];

  for (let semester = 1; semester <= maxSemester; semester++) {
    const record = semesters.find(
      (item: any) => Number(item.semester) === semester
    );

    if (!record) {
      missing.push(`Semester ${semester}`);
      continue;
    }

    const sgpa = Number(record.sgpa);
    const credits = Number(record.credits);

    const validSgpa =
      record.sgpa !== null &&
      record.sgpa !== undefined &&
      record.sgpa !== '' &&
      Number.isFinite(sgpa) &&
      sgpa >= 0 &&
      sgpa <= 10;

    const validCredits =
      record.credits !== null &&
      record.credits !== undefined &&
      record.credits !== '' &&
      Number.isFinite(credits) &&
      credits > 0;

    if (!validSgpa || !validCredits) {
      missing.push(`Semester ${semester}`);
    }
  }

  const totalFields = 8 + maxSemester * 2;
  const completedFields = totalFields - missing.length;

  return totalFields > 0
    ? Math.round((completedFields / totalFields) * 100)
    : 0;
}

export default function ProfileScreen() {
  const { profile, refresh } = useAuth();

  const [rows, setRows] = useState(profile?.semesters || []);
  const [sgpaDrafts, setSgpaDrafts] = useState<
    Record<number, string>
  >({});

  const [name, setName] = useState(profile?.name || '');
  const [active, setActive] = useState(
    String(profile?.activeBacklogs ?? '')
  );
  const [dead, setDead] = useState(
    String(profile?.deadBacklogs ?? '')
  );
  const [branch, setBranch] = useState(
    profile?.branch || ''
  );

  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  // Keep a reference to the Page ScrollView so Edit Profile can scroll to the editor.
  const pageScrollRef = useRef<ScrollView | null>(null);
  const shouldScrollToEditor = useRef(false);

  const cgpa = useMemo(
    () =>
      calculateCgpa(
        rows.map(r => ({
          ...r,
          sgpa:
            sgpaDrafts[r.semester] !== undefined
              ? sgpaDrafts[r.semester] === ''
                ? 0
                : Number(sgpaDrafts[r.semester])
              : r.sgpa,
        }))
      ),
    [rows, sgpaDrafts]
  );

  if (!profile) return null;

  const maxSemester =
    profile.currentYear === 3
      ? 5
      : profile.currentYear === 4
        ? 7
        : 8;

  // Calculate completion using current form values while editing.
  const completionProfile = {
    ...profile,
    name: editing ? name : profile.name,
    branch: editing ? branch : profile.branch,
    activeBacklogs: editing
      ? active === '' ? null : Number(active)
      : profile.activeBacklogs,
    deadBacklogs: editing
      ? dead === '' ? null : Number(dead)
      : profile.deadBacklogs,
    semesters: editing
      ? rows.map(r => ({
          ...r,
          sgpa:
            sgpaDrafts[r.semester] !== undefined
              ? sgpaDrafts[r.semester]
              : r.sgpa,
        }))
      : profile.semesters,
  };

  const completionPercentage =
    getProfileCompletion(completionProfile);

  // Check required semester SGPA and credits.
  const requiredSemesterResultsComplete = Array.from(
    { length: maxSemester },
    (_, index) => index + 1
  ).every(semester => {
    const row = rows.find(
      r => Number(r.semester) === semester
    );

    if (!row) return false;

    const sgpaValue =
      sgpaDrafts[semester] !== undefined
        ? sgpaDrafts[semester]
        : String(row.sgpa ?? '');

    const sgpa = Number(sgpaValue);
    const credits = Number(row.credits);

    return (
      sgpaValue !== '' &&
      Number.isFinite(sgpa) &&
      sgpa >= 0 &&
      sgpa <= 10 &&
      Number.isFinite(credits) &&
      credits > 0
    );
  });

  const changeSgpa = (
    semester: number,
    value: string
  ) => {
    let v = value.replace(/[^0-9.]/g, '');

    const parts = v.split('.');

    if (parts.length > 2) {
      v = parts[0] + '.' + parts.slice(1).join('');
    }

    const decimalParts = v.split('.');

    if (decimalParts[1]?.length > 2) {
      v =
        decimalParts[0] +
        '.' +
        decimalParts[1].slice(0, 2);
    }

    if (Number(v) > 10) {
      v = '10';
    }

    setSgpaDrafts(p => ({
      ...p,
      [semester]: v,
    }));
  };

  const addSemester = () => {
    const used = new Set(
      rows.map(r => r.semester)
    );

    const next = Array.from(
      { length: 8 },
      (_, i) => i + 1
    ).find(n => !used.has(n));

    if (!next) {
      return Alert.alert(
        'Academic record',
        'All eight semesters are already added.'
      );
    }

    setRows(p =>
      [
        ...p,
        {
          semester: next,
          sgpa: 0,
          credits: 0,
        },
      ].sort((a, b) => a.semester - b.semester)
    );
  };

  const save = async () => {
    const savedRows = rows.map(r => ({
      ...r,
      sgpa:
        sgpaDrafts[r.semester] === undefined
          ? Number(r.sgpa)
          : sgpaDrafts[r.semester] === ''
            ? 0
            : Number(sgpaDrafts[r.semester]),
    }));

    if (
      savedRows.some(
        r =>
          !Number.isFinite(r.sgpa) ||
          r.sgpa < 0 ||
          r.sgpa > 10 ||
          !Number.isFinite(r.credits) ||
          r.credits < 0
      )
    ) {
      Alert.alert(
        'Invalid value',
        'SGPA must be between 0 and 10. Credits can be left empty.'
      );
      return;
    }

    if (
      [active, dead].some(
        v =>
          v !== '' &&
          (
            !Number.isInteger(Number(v)) ||
            Number(v) < 0
          )
      )
    ) {
      Alert.alert(
        'Invalid backlog count',
        'Enter a non-negative whole number or leave it empty.'
      );
      return;
    }

    try {
      setBusy(true);

      const nextCgpa = calculateCgpa(savedRows);

      const nextProfile = {
        ...profile,
        name: name.trim(),
        branch,
        semesters: savedRows,
        activeBacklogs: active === '' ? 0 : Number(active),
        deadBacklogs: dead === '' ? 0 : Number(dead),
      };

      // Save the same completion calculation used by the dashboard.
      const nextCompletion = getProfileCompletion(nextProfile);

      await setDoc(
        doc(db, 'users', profile.uid),
        {
          name: name.trim(),
          branch,
          semesters: savedRows,
          cgpa: nextCgpa,
          activeBacklogs:
            active === '' ? 0 : Number(active),
          deadBacklogs:
            dead === '' ? 0 : Number(dead),
          profileComplete: nextCompletion >= 95,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      setRows(savedRows);
      setSgpaDrafts({});

      await refresh();

      setEditing(false);

      Alert.alert(
        'Profile saved',
        `Your profile has been saved. CGPA: ${nextCgpa.toFixed(2)}`
      );
    } catch (e: any) {
      Alert.alert(
        'Could not save',
        e.message || 'Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const startEditing = () => {
    shouldScrollToEditor.current = true;
    setName(profile.name || '');
    setBranch(profile.branch || '');
    setRows(profile.semesters || []);
    setSgpaDrafts({});
    setActive(String(profile.activeBacklogs ?? ''));
    setDead(String(profile.deadBacklogs ?? ''));
    setEditing(true);
  };

  const scrollToEditor = (event: any) => {
    // Only scroll when the editor is first opened.
    // Adding/removing semesters also triggers onLayout, so ignore those updates.
    if (!shouldScrollToEditor.current) return;

    shouldScrollToEditor.current = false;

    const editorY = event.nativeEvent.layout.y;
    pageScrollRef.current?.scrollTo({
      y: Math.max(0, editorY - 12),
      animated: true,
    });
  };

  return (
    <Page scrollRef={ref => { pageScrollRef.current = ref; }}>
      <Heading sub="Your academic record and placement profile.">
        My profile
      </Heading>

      {/* Profile overview */}
      <Card>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontSize: 20,
              fontWeight: '800',
              color: C.navy,
            }}
          >
            {profile.name || 'Student profile'}
          </Text>

          <Pill
            text={
              (profile.roles || []).includes('coordinator') &&
              profile.coordinatorApproved
                ? 'Student + Coordinator'
                : 'Student'
            }
            color={C.blue}
          />
        </View>

        <Text style={{ color: C.muted, marginTop: 6 }}>
          {profile.enrollmentNo} · {profile.email}
        </Text>

        <Text style={{ color: C.muted, marginTop: 4 }}>
          {profile.currentYear === 3 ? '3rd' : '4th'} year ·
          Class of {profile.graduationYear}
        </Text>

        <Text style={{ color: C.muted, marginTop: 8 }}>
          Branch: {profile.branch || '—'} · CGPA:{' '}
          {Number(profile.cgpa || 0).toFixed(2)}
        </Text>

        <Btn
          title="Edit profile"
          onPress={startEditing}
          secondary
        />
      </Card>

      {/* Profile completion percentage */}
      <Card>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: C.navy,
            }}
          >
            Profile completion
          </Text>

          <Text
            style={{
              fontSize: 18,
              fontWeight: '900',
              color: C.blue,
            }}
          >
            {completionPercentage}%
          </Text>
        </View>

        <View
          style={{
            height: 10,
            width: '100%',
            backgroundColor: '#E9EEEA',
            borderRadius: 10,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              height: '100%',
              width: `${completionPercentage}%`,
              backgroundColor: C.blue,
              borderRadius: 10,
            }}
          />
        </View>

        <Text
          style={{
            color: C.muted,
            fontSize: 12,
            marginTop: 9,
          }}
        >
          {completionPercentage === 100
            ? 'Your profile is complete.'
            : 'Complete your personal details and academic results to reach 100%.'}
        </Text>
      </Card>

      {/* Resume section - currently unavailable */}
      <Card>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '800',
                color: C.navy,
              }}
            >
              Resume
            </Text>

            <Text
              style={{
                color: C.muted,
                fontSize: 12,
                marginTop: 5,
                lineHeight: 18,
              }}
            >
              Upload and manage your resume. This feature is currently unavailable.
            </Text>
          </View>

          <View
            style={{
              backgroundColor: '#EEF1EE',
              paddingHorizontal: 11,
              paddingVertical: 7,
              borderRadius: 9,
            }}
          >
            <Text
              style={{
                color: C.muted,
                fontSize: 11,
                fontWeight: '800',
              }}
            >
              Coming soon
            </Text>
          </View>
        </View>

        <TouchableOpacity
          disabled
          activeOpacity={1}
          style={{
            marginTop: 13,
            padding: 12,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: '#DDE3DE',
            borderStyle: 'dashed',
            alignItems: 'center',
            backgroundColor: '#F7F8F7',
            opacity: 0.6,
          }}
        >
          <Text
            style={{
              color: C.muted,
              fontWeight: '700',
            }}
          >
            + Add resume
          </Text>
        </TouchableOpacity>
      </Card>

      {/* Editable profile section */}
      {editing && (
        <View onLayout={scrollToEditor}>
          <>
          <Card>
            <Heading sub="Only fill in what you have. All fields can be left blank.">
              Personal details
            </Heading>

            <Field
              label="Full name"
              value={name}
              onChangeText={setName}
            />

            <Text
              style={{
                fontWeight: '700',
                color: C.navy,
                marginBottom: 8,
              }}
            >
              Branch
            </Text>

            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 7,
              }}
            >
              {BRANCHES.map(b => (
                <TouchableOpacity
                  key={b}
                  onPress={() => setBranch(b)}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    backgroundColor:
                      branch === b ? C.blue : '#EEF2EE',
                  }}
                >
                  <Text
                    style={{
                      color:
                        branch === b ? 'white' : C.navy,
                      fontWeight: '700',
                    }}
                  >
                    {b}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          <Heading sub="Enter SGPA as a decimal (for example, 8.75). Credits are optional.">
            Semester results
          </Heading>

          {rows.map(r => (
            <Card key={r.semester}>
              <Text
                style={{
                  fontWeight: '800',
                  color: C.navy,
                  marginBottom: 10,
                }}
              >
                Semester {r.semester}
              </Text>

              <Field
                label="SGPA (0–10)"
                value={
                  sgpaDrafts[r.semester] ??
                  String(r.sgpa ?? '')
                }
                onChangeText={v =>
                  changeSgpa(r.semester, v)
                }
                keyboardType="decimal-pad"
                placeholder="e.g. 8.75"
              />

              <Field
                label="Credits"
                value={String(r.credits || '')}
                onChangeText={v =>
                  setRows(p =>
                    p.map(x =>
                      x.semester === r.semester
                        ? {
                            ...x,
                            credits:
                              v === ''
                                ? 0
                                : Number(
                                    v.replace(/[^0-9]/g, '')
                                  ),
                          }
                        : x
                    )
                  )
                }
                keyboardType="numeric"
                placeholder="Optional"
              />

              <TouchableOpacity
                onPress={() => {
                  setRows(p =>
                    p.filter(
                      x => x.semester !== r.semester
                    )
                  );

                  setSgpaDrafts(p => {
                    const n = { ...p };
                    delete n[r.semester];
                    return n;
                  });
                }}
              >
                <Text
                  style={{
                    color: C.red,
                    fontWeight: '700',
                  }}
                >
                  Delete semester
                </Text>
              </TouchableOpacity>
            </Card>
          ))}

          <Btn
            title="+ Add semester"
            onPress={addSemester}
            secondary
          />

          <Card>
            <Text
              style={{
                fontWeight: '700',
                color: C.muted,
              }}
            >
              Calculated CGPA
            </Text>

            <Text
              style={{
                fontSize: 34,
                fontWeight: '900',
                color: C.blue,
                marginTop: 4,
              }}
            >
              {cgpa.toFixed(2)}
            </Text>

            <Text
              style={{
                color: C.muted,
                fontSize: 12,
              }}
            >
              Credit-weighted. Not manually editable.
            </Text>
          </Card>

          <Card>
            <Heading>Backlog details</Heading>

            <Field
              label="Active backlogs"
              value={active}
              onChangeText={setActive}
              keyboardType="numeric"
              placeholder="Optional"
            />

            <Field
              label="Dead backlogs"
              value={dead}
              onChangeText={setDead}
              keyboardType="numeric"
              placeholder="Optional"
            />
          </Card>

          <Btn
            title={
              busy
                ? 'Saving…'
                : requiredSemesterResultsComplete
                  ? 'Done'
                  : 'Save profile'
            }
            onPress={save}
            disabled={busy}
          />

          <Btn
            title="Cancel"
            onPress={() => setEditing(false)}
            secondary
          />
          </>
        </View>
      )}
    </Page>
  );
}
