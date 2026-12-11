import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { GC, GS, GOLD, GRADES, normGrade, fmtConf } from '../theme';
import { GENERAL_HANDLING, HANDLING_CATEGORIES, HANDLING_REFERENCES, GN, CLASS_RECOMMENDATIONS, buildWhySummary } from '../data';
import { DEFECT_WARNING_MESSAGE } from '../grading';
import { Card, Txt, Btn, Kernel } from '../components';
import { useApp } from '../AppContext';
import { sfx } from '../sound';

function ClassIllustration({ grade }) {
  const safeGrade = grade || 'Class I';
  const c = GC[safeGrade] || GOLD;
  return (
    <View style={{
      width: 74,
      height: 74,
      borderRadius: 24,
      backgroundColor: 'rgba(255,255,255,0.12)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <Kernel g={safeGrade} size={52} rot={-18} />
      <View style={{
        position: 'absolute',
        right: -6,
        bottom: -6,
        minWidth: 28,
        height: 24,
        paddingHorizontal: 6,
        borderRadius: 10,
        backgroundColor: c,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#0f3423',
      }}>
        <Text style={{ color: '#fff', fontSize: 11, fontFamily: 'OpenRunde-Bold' }}>
          {grade ? GS[safeGrade] : 'TIE'}
        </Text>
      </View>
    </View>
  );
}

export default function Recommendations() {
  const { T, dark, recScan, setScr, openCam, anim } = useApp();
  const [showReferences,setShowReferences] = useState(false);
  const [expandedClasses, setExpandedClasses] = useState({});

  if (!recScan) return null;

  const isAmbiguous = Boolean(recScan.isAmbiguous);
  const g = recScan.g ? normGrade(recScan.x || recScan.g) : null;
  const c = isAmbiguous ? GOLD : (GC[g] || GC['Class I']);
  const why = buildWhySummary(recScan);

  const counts = recScan.counts || null;
  const totalKernels = typeof recScan.total === 'number' && recScan.total > 0
    ? recScan.total
    : (counts ? GRADES.reduce((s, k) => s + (counts[k] || 0), 0) : 0);

  const detectedClassEntries = counts && totalKernels > 0
    ? GRADES
        .filter(cls => (counts[cls] || 0) > 0)
        .map(cls => {
          const count = counts[cls] || 0;
          const pct = recScan.classPercentages?.[cls] ?? ((count / totalKernels) * 100);
          return { cls, count, pct, isLegacyFallback: false };
        })
    : (g ? [{ cls: g, count: null, pct: null, isLegacyFallback: true }] : []);

  const maxCount = Math.max(0,...detectedClassEntries.map(row=>row.count || 0));
  const dominant = detectedClassEntries.filter(row=>row.count===maxCount);
  const initiallyOpen = cls => detectedClassEntries.length===1 || (dominant.length===1 && dominant[0].cls===cls);

  const defectCountVal = typeof recScan.defectCount === 'number'
    ? recScan.defectCount
    : (typeof counts?.['Defect'] === 'number' ? counts['Defect'] : 0);
  const toggleClassCard = (cls) => {
    sfx('tap');
    setExpandedClasses(prev => ({ ...prev, [cls]: !(prev[cls] ?? initiallyOpen(cls)) }));
  };

  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 125 }} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={T.hero}
          style={{ padding: 20, paddingTop: 56, paddingBottom: 24, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Pressable
              onPress={() => { sfx('tap'); setScr(recScan.fromHistory ? 'hist' : 'res', -1); }}
              style={({ pressed }) => ({
                width: 42,
                height: 42,
                borderRadius: 14,
                backgroundColor: 'rgba(255,255,255,0.12)',
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ scale: pressed && anim ? 0.94 : 1 }],
              })}
            >
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </Pressable>
            <Text style={{ color: '#fff', fontFamily: 'OpenRunde-Bold', fontSize: 17 }}>Recommendations</Text>
            <View style={{ width: 42 }} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 20 }}>
            <ClassIllustration grade={g} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 24, fontFamily: 'OpenRunde-Bold' }}>
                {isAmbiguous ? 'Ambiguous Sample' : (g ? GN[g][0] : 'Sample Summary')}
              </Text>
              <Text style={{ color: '#ffffffc4', fontSize: 13.5, marginTop: 3 }}>{why.headline}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.14)' }}>
                  <Text style={{ color: '#fff', fontSize: 11.5, fontFamily: 'OpenRunde-Bold' }}>
                    {fmtConf(recScan.c)} confidence
                  </Text>
                </View>
                {totalKernels > 0 && (
                  <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.14)' }}>
                    <Text style={{ color: '#fff', fontSize: 11.5, fontFamily: 'OpenRunde-Bold' }}>
                      {totalKernels} kernels
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </LinearGradient>

        <View style={{ padding: 20, gap: 14 }}>
          {/* Defect Warning Banner */}
          {recScan.defectWarning && (
            <View accessibilityRole="alert" style={{
              backgroundColor: GC.C + '1a',
              borderWidth: 1,
              borderColor: GC.C + '55',
              borderRadius: 22,
              padding: 15,
              gap: 10,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <Ionicons name="warning" size={20} color={GC.C} style={{ marginTop: 1 }} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Txt s={14.5} w="800" c={GC.C}>
                    Defect Warning · {defectCountVal} defective ({typeof recScan.defectRate === 'number' ? `${recScan.defectRate.toFixed(1)}%` : '≥1%'})
                  </Txt>
                  <Txt s={13} w="600" style={{ lineHeight: 18 }}>
                    {DEFECT_WARNING_MESSAGE}
                  </Txt>
                </View>
              </View>
              <Pressable
                onPress={() => { sfx('tap'); openCam(); }}
                style={({ pressed }) => ({
                  alignSelf: 'flex-start',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: GC.C,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <Ionicons name="scan-outline" size={15} color="#fff" />
                <Text style={{ color: '#fff', fontFamily: 'OpenRunde-Bold', fontSize: 12.5 }}>Scan again</Text>
              </Pressable>
            </View>
          )}

          {/* Dynamic Class-Based Recommendations Accordion Cards */}
          <View>
            <Txt s={17.5} w="800" style={{ marginBottom: 10 }}>Post-harvest recommendations</Txt>

            <View style={{ gap: 10 }}>
              {detectedClassEntries.map(({ cls, count, pct, isLegacyFallback }) => {
                const info = CLASS_RECOMMENDATIONS[cls];
                const col = GC[cls] || T.g2;
                const open = expandedClasses[cls] ?? initiallyOpen(cls);
                return (
                  <Card key={cls} style={{ borderWidth: 1, borderColor: open ? col + '55' : T.line, padding: 0, overflow: 'hidden' }}>
                    <Pressable
                      accessibilityRole="button" accessibilityState={{expanded:open}}
                      onPress={() => toggleClassCard(cls)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}
                    >
                      <View style={{
                        width: 54,
                        height: 54,
                        borderRadius: 16,
                        backgroundColor: dark ? '#1d2922' : '#f4f1ea',
                        borderWidth: 1,
                        borderColor: col + '44',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <Kernel g={cls} size={42} rot={-18} />
                      </View>
                      <View style={{ flex: 1, gap: 3 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                          <Txt s={15.5} w="800">{cls}</Txt>
                          {!isLegacyFallback && (
                            <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, backgroundColor: col + '20' }}>
                              <Text style={{ color: col, fontFamily: 'OpenRunde-Bold', fontSize: 11 }}>
                                {count} {count === 1 ? 'kernel' : 'kernels'} · {pct.toFixed(1)}%
                              </Text>
                            </View>
                          )}
                        </View>
                        <Txt s={12.5} c={T.mute} style={{ lineHeight: 17 }}>{GN[cls][1]}</Txt>
                      </View>
                      <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={T.mute} />
                    </Pressable>

                    {open && (
                      <View style={{
                        paddingHorizontal: 15,
                        paddingBottom: 15,
                        paddingTop: 12,
                        borderTopWidth: 1,
                        borderTopColor: T.line,
                        gap: 9,
                      }}>
                        {info.map((step, i) => (
                          <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                            <View style={{
                              width: 22,
                              height: 22,
                              borderRadius: 11,
                              backgroundColor: col + '22',
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginTop: 1,
                            }}>
                              <Text style={{ color: col, fontFamily: 'OpenRunde-Bold', fontSize: 11.5 }}><Ionicons name={HANDLING_CATEGORIES[i][1]} size={14} color={col}/></Text>
                            </View>
                            <View style={{flex:1,gap:3}}><Txt w="800">{HANDLING_CATEGORIES[i][0]}</Txt><Txt s={13.5} style={{lineHeight:20}}>{step}</Txt></View>
                          </View>
                        ))}
                      </View>
                    )}
                  </Card>
                );
              })}
            </View>
            <Txt s={11.5} c={T.mute} style={{ marginTop: 8 }}>
              Visual grading assesses appearance. Check moisture separately. A scan cannot establish food safety.
            </Txt>
          </View>

          <Card>
            <Pressable accessibilityRole="button" accessibilityState={{expanded:showReferences}} onPress={()=>setShowReferences(v=>!v)}>
              <Txt w="800">Handling practices & references {showReferences?'▴':'▾'}</Txt>
            </Pressable>
            {showReferences && <View style={{gap:8,marginTop:12}}>
              {GENERAL_HANDLING.map(([name,body])=><View key={name}><Txt w="700">{name}</Txt><Txt s={13}>{body}</Txt></View>)}
              <Txt w="700">References</Txt>
              {HANDLING_REFERENCES.map(([name,url])=><View key={url}><Txt s={13}>{name}</Txt><Text selectable style={{color:T.g2}}>{url}</Text></View>)}
              <Txt s={13}>Quality and Post-Harvest Decision Support · Transcribed interview with agricultural expert</Txt>
            </View>}
          </Card>
          {/* Compact Why bullets */}
          <Card style={{ borderWidth: 1, borderColor: T.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Ionicons name="sparkles-outline" size={17} color={GOLD} />
              <Txt s={15.5} w="800">Sample analysis summary</Txt>
            </View>
            <View style={{ gap: 7 }}>
              {why.factors.slice(0, 4).map((f, idx) => (
                <View key={idx} style={{ flexDirection: 'row', gap: 8 }}>
                  <Text style={{ color: c, fontFamily: 'OpenRunde-Bold' }}>•</Text>
                  <Txt s={13.5} c={idx === 0 ? T.ink : T.mute} style={{ flex: 1, lineHeight: 19 }}>{f}</Txt>
                </View>
              ))}
            </View>
          </Card>

        </View>
      </ScrollView>

      <View style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: T.bg,
        borderTopWidth: 1,
        borderTopColor: T.line,
        paddingHorizontal: 20,
        paddingTop: 14,
        paddingBottom: 32,
        flexDirection: 'row',
      }}>
        <Btn t="Done" onPress={() => setScr(recScan.fromHistory ? 'hist' : 'home', -1)} />
      </View>
    </View>
  );
}
