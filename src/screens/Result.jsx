import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, Animated, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { GOLD, GC, GS, GRADES, normGrade, pc, fmtConf } from '../theme';
import { GN } from '../data';
import { DEFECT_WARNING_MESSAGE } from '../grading';
import { Txt, Btn, Kernel } from '../components';
import { useApp } from '../AppContext';
import { sfx } from '../sound';

const HERO_THEME = {
  'Extra Class': {
    grad: ['#0f3d28', '#175438', '#0c2b1d'],
    glow: 'rgba(52, 211, 153, 0.18)',
    verdict: 'Top-grade whole kernel',
    icon: 'ribbon',
  },
  'Class I': {
    grad: ['#0e3832', '#154f46', '#0b2824'],
    glow: 'rgba(45, 212, 191, 0.18)',
    verdict: 'Good whole kernel',
    icon: 'checkmark-circle',
  },
  'Class II': {
    grad: ['#3a2d0f', '#4f3c13', '#261d0a'],
    glow: 'rgba(245, 158, 11, 0.20)',
    verdict: 'Minor surface flaws',
    icon: 'alert-circle',
  },
  'Defect': {
    grad: ['#3d1616', '#561d1d', '#290f0f'],
    glow: 'rgba(248, 113, 113, 0.20)',
    verdict: 'Sort out / reject',
    icon: 'warning',
  },
};

export default function Result() {
  const {
    T, dark, cur, saving, persistError, retryPersist,
    openCam, save, askDiscard, openRecommendations, setZoomImg, anim,
  } = useApp();
  const heroScale = useRef(new Animated.Value(anim ? 0.94 : 1)).current;
  const heroFade = useRef(new Animated.Value(anim ? 0 : 1)).current;
  const [stageBox, setStageBox] = useState({ width: 0, height: 224 });
  const [natSize, setNatSize] = useState({ width: 0, height: 0 });
  const [showAllKernels, setShowAllKernels] = useState(false);

  useEffect(() => {
    if (!cur) return;
    setShowAllKernels(false);
    if (cur.imageWidth && cur.imageHeight) {
      setNatSize({ width: cur.imageWidth, height: cur.imageHeight });
    } else {
      setNatSize({ width: 0, height: 0 });
    }
  }, [cur?.id, cur?.imageWidth, cur?.imageHeight]);

  const activePhotoUri = useMemo(() => {
    if (!cur) return null;
    return cur.originalImg || cur.img || cur.annotatedImg || null;
  }, [cur]);

  useEffect(() => {
    if (!activePhotoUri) return;
    let cancelled = false;
    Image.getSize(
      activePhotoUri,
      (w, h) => {
        if (!cancelled && w > 0 && h > 0) setNatSize({ width: w, height: h });
      },
      () => { }
    );
    return () => { cancelled = true; };
  }, [activePhotoUri]);

  useEffect(() => {
    if (!cur) return;
    if (!anim) {
      heroScale.setValue(1);
      heroFade.setValue(1);
      return;
    }
    heroScale.setValue(0.94);
    heroFade.setValue(0);
    Animated.parallel([
      Animated.spring(heroScale, { toValue: 1, damping: 15, stiffness: 170, useNativeDriver: true }),
      Animated.timing(heroFade, { toValue: 1, duration: 240, useNativeDriver: true }),
    ]).start();
  }, [cur?.id, anim, heroScale, heroFade]);

  if (!cur) return null;
  const isUnsuccessful = Boolean(cur.isUnsuccessful);
  const isAmbiguous = Boolean(cur.isAmbiguous);
  const g = cur.g ? normGrade(cur.g) : null;
  const c = isUnsuccessful ? GC.C : isAmbiguous ? GOLD : (GC[g] || GC['Class I']);
  const ht = isUnsuccessful
    ? HERO_THEME['Defect']
    : isAmbiguous
      ? HERO_THEME['Class II']
      : (HERO_THEME[g] || HERO_THEME['Class I']);
  const hasConf = typeof cur.c === 'number' && Number.isFinite(cur.c);
  const confPct = hasConf ? pc(cur.c) : null;
  const realKernels = Array.isArray(cur.kernels) ? cur.kernels : [];
  const visibleKernels = showAllKernels ? realKernels : realKernels.slice(0, 6);
  const defectCountVal = typeof cur.defectCount === 'number'
    ? cur.defectCount
    : (typeof cur.counts?.['Defect'] === 'number' ? cur.counts['Defect'] : 0);

  // Compute aspect-ratio-preserving image rect inside the preview card
  const previewFit = (() => {
    const sw = Math.max(1, stageBox.width);
    const sh = Math.max(1, stageBox.height);
    if (natSize.width > 0 && natSize.height > 0) {
      const r = natSize.width / natSize.height;
      const sr = sw / sh;
      return r > sr ? { w: sw, h: sw / r } : { w: sh * r, h: sh };
    }
    return { w: sw, h: sh };
  })();

  const openZoomViewer = () => {
    if (!activePhotoUri) return;
    sfx('tap');
    setZoomImg({
      img: activePhotoUri,
      originalImg: cur.originalImg || activePhotoUri,
      initialMode: 'original',
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 52, paddingBottom: 124, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Floating Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
          <Pressable
            onPress={() => { sfx('tap'); askDiscard(); }}
            style={({ pressed }) => ({
              width: 40,
              height: 40,
              borderRadius: 14,
              backgroundColor: T.card,
              borderWidth: 1,
              borderColor: T.line,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ scale: pressed && anim ? 0.94 : 1 }],
            })}
          >
            <Ionicons name="chevron-back" size={21} color={T.ink} />
          </Pressable>

          <Txt s={16} w="800">Scan Result</Txt>

          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 99,
            backgroundColor: isUnsuccessful ? GC.C + '22' : isAmbiguous ? GOLD + '22' : (cur.rv ? GC.B + '22' : c + '1c'),
          }}>
            <Ionicons
              name={isUnsuccessful ? 'alert-circle' : isAmbiguous ? 'help-circle' : (cur.rv ? 'flag' : 'sparkles')}
              size={12}
              color={isUnsuccessful ? GC.C : isAmbiguous ? GOLD : (cur.rv ? GC.B : c)}
            />
            <Text style={{
              color: isUnsuccessful ? GC.C : isAmbiguous ? GOLD : (cur.rv ? GC.B : c),
              fontFamily: 'OpenRunde-Bold',
              fontSize: 11.5,
            }}>
              {isUnsuccessful ? 'No Kernels' : isAmbiguous ? 'Ambiguous' : (cur.rv ? 'Review' : 'AI Graded')}
            </Text>
          </View>
        </View>

        {/* Storage Retry Banner (only if AsyncStorage persistence failed) */}
        {persistError && (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: GC.C + '1f',
            borderWidth: 1,
            borderColor: GC.C + '44',
            borderRadius: 18,
            paddingHorizontal: 14,
            paddingVertical: 10,
          }}>
            <Ionicons name="cloud-offline-outline" size={18} color={GC.C} />
            <Txt s={12.5} w="600" style={{ flex: 1 }}>
              Could not save to local storage. Tap retry to preserve this scan.
            </Txt>
            <Pressable
              onPress={() => { sfx('tap'); retryPersist(); }}
              style={{
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 10,
                backgroundColor: GC.C,
              }}
            >
              <Text style={{ color: '#fff', fontFamily: 'OpenRunde-Bold', fontSize: 12 }}>Retry</Text>
            </Pressable>
          </View>
        )}

        {/* Grade-Adaptive Editorial Hero Card */}
        <Animated.View style={{ opacity: heroFade, transform: [{ scale: heroScale }] }}>
          <LinearGradient
            colors={ht.grad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 32,
              padding: 20,
              overflow: 'hidden',
              shadowColor: '#000',
              shadowOpacity: dark ? 0.35 : 0.16,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 10 },
              elevation: 6,
            }}
          >
            {/* Subtle Ambient Top-Right Glow */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: -45,
                right: -35,
                width: 170,
                height: 170,
                borderRadius: 85,
                backgroundColor: ht.glow,
              }}
            />

            {/* Visual Stage: AI-Annotated / Original Photo OR Spotlight Peanut */}
            {activePhotoUri ? (
              <View style={{ marginBottom: 16 }}>
                <Pressable
                  onPress={openZoomViewer}
                  onLayout={(e) => {
                    const { width, height } = e.nativeEvent.layout;
                    if (width > 0 && height > 0) setStageBox({ width, height });
                  }}
                  style={{
                    width: '100%',
                    height: 224,
                    borderRadius: 22,
                    overflow: 'hidden',
                    backgroundColor: '#0a120e',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.12)',
                  }}
                >
                  <View style={{ width: previewFit.w, height: previewFit.h }}>
                    <Image
                      source={{ uri: activePhotoUri }}
                      onLoad={(e) => {
                        const s = e?.nativeEvent?.source;
                        if (s?.width > 0 && s?.height > 0) {
                          setNatSize({ width: s.width, height: s.height });
                        }
                      }}
                      style={{ width: previewFit.w, height: previewFit.h }}
                      resizeMode="contain"
                    />
                  </View>

                  <View style={{
                    position: 'absolute',
                    right: 10,
                    bottom: 10,
                    backgroundColor: 'rgba(0,0,0,0.68)',
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 99,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                  }}>
                    <Ionicons name="expand-outline" size={13} color="#fff" />
                    <Text style={{ color: '#fff', fontSize: 11, fontFamily: 'OpenRunde-Bold' }}>Zoom</Text>
                  </View>
                </Pressable>
              </View>
            ) : (
              <View style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 6, paddingBottom: 14 }}>
                <View style={{
                  width: 146,
                  height: 146,
                  borderRadius: 73,
                  backgroundColor: ht.glow,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <View style={{
                    width: 118,
                    height: 118,
                    borderRadius: 59,
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.16)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Kernel g={g || 'Class I'} size={96} rot={-16} />
                  </View>
                </View>
              </View>
            )}

            {/* Centered Verdict & Grade Pill */}
            <View style={{ alignItems: 'center', gap: 4 }}>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 11,
                paddingVertical: 4,
                borderRadius: 99,
                backgroundColor: c,
              }}>
                <Ionicons name={ht.icon} size={13} color="#fff" />
                <Text style={{ color: '#fff', fontFamily: 'OpenRunde-Bold', fontSize: 11.5, letterSpacing: 0.4 }}>
                  {isUnsuccessful
                    ? 'UNSUCCESSFUL SCAN'
                    : isAmbiguous
                      ? 'TIED COUNTS · RESCAN ADVISED'
                      : `${GS[g]} · ${ht.verdict.toUpperCase()}`}
                </Text>
              </View>

              <Text style={{
                color: '#fff',
                fontFamily: 'OpenRunde-Bold',
                fontSize: isUnsuccessful || isAmbiguous ? 28 : 34,
                letterSpacing: -0.7,
                marginTop: 4,
                textAlign: 'center',
              }}>
                {isUnsuccessful
                  ? 'No Kernels Detected'
                  : isAmbiguous
                    ? 'Ambiguous Sample'
                    : GN[g][0]}
              </Text>

              {isAmbiguous && Array.isArray(cur.tiedClasses) && cur.tiedClasses.length > 1 && (
                <Text style={{ color: 'rgba(255,255,255,0.82)', fontFamily: 'OpenRunde-Medium', fontSize: 13, textAlign: 'center' }}>
                  Tied between {cur.tiedClasses.join(' and ')}
                </Text>
              )}

              {!isUnsuccessful && !isAmbiguous && typeof cur.dominantClassShare === 'number' && (
                <Text style={{ color: 'rgba(255,255,255,0.78)', fontFamily: 'OpenRunde-Medium', fontSize: 12.5 }}>
                  Dominant share: {cur.dominantClassShare.toFixed(1)}%
                  {typeof cur.total === 'number' ? ` · ${cur.total} kernels` : ''}
                </Text>
              )}
            </View>

            {/* Integrated Sleek Confidence Meter */}
            <View style={{
              marginTop: 16,
              backgroundColor: 'rgba(0,0,0,0.24)',
              borderRadius: 16,
              paddingHorizontal: 14,
              paddingVertical: 11,
              gap: 8,
            }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: 'rgba(255,255,255,0.72)', fontFamily: 'OpenRunde-Semibold', fontSize: 12 }}>
                  {typeof cur.total === 'number' ? `Avg Model Confidence · ${cur.total} kernels` : 'Avg Model Confidence'}
                </Text>
                <Text style={{ color: '#fff', fontFamily: 'OpenRunde-Bold', fontSize: 15 }}>
                  {fmtConf(cur.c)}
                </Text>
              </View>
              <View style={{
                height: 6,
                borderRadius: 99,
                backgroundColor: 'rgba(255,255,255,0.14)',
                overflow: 'hidden',
              }}>
                <View style={{
                  width: confPct !== null ? `${Math.max(confPct, 4)}%` : '0%',
                  height: '100%',
                  borderRadius: 99,
                  backgroundColor: cur.rv ? GOLD : c,
                }} />
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Defect Warning & Rescan Recommendation Banner */}
        {cur.defectWarning && !isUnsuccessful && (
          <View style={{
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
                  Defect Warning · {defectCountVal} defective ({typeof cur.defectRate === 'number' ? `${cur.defectRate.toFixed(1)}%` : '≥1%'})
                </Txt>
                <Txt s={13} w="600" style={{ lineHeight: 18 }}>
                  {DEFECT_WARNING_MESSAGE}
                </Txt>
                {g && (
                  <Txt s={12} c={T.mute}>
                    Provisional dominant class: {GN[g][0]}
                  </Txt>
                )}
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

        {/* Unsuccessful / Ambiguous Rescan Banner */}
        {(isUnsuccessful || isAmbiguous) && (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: GOLD + '1f',
            borderWidth: 1,
            borderColor: GOLD + '55',
            borderRadius: 18,
            paddingHorizontal: 14,
            paddingVertical: 12,
          }}>
            <Ionicons name="refresh-circle" size={20} color={GOLD} />
            <Txt s={13} w="600" style={{ flex: 1, lineHeight: 18 }}>
              {isUnsuccessful
                ? 'No valid kernels were detected. Spread 5+ kernels on the tray and scan again.'
                : 'Multiple classes tied for highest count. Re-sort or rescan the sample.'}
            </Txt>
          </View>
        )}

        {/* Low-Confidence Banner (1-liner) */}
        {cur.rv && !isUnsuccessful && (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: GC.B + '1f',
            borderWidth: 1,
            borderColor: GC.B + '44',
            borderRadius: 18,
            paddingHorizontal: 14,
            paddingVertical: 10,
          }}>
            <Ionicons name="alert-circle" size={18} color={GC.B} />
            <Txt s={13} w="600" style={{ flex: 1 }}>
              Low model confidence — consider rescanning under even lighting.
            </Txt>
          </View>
        )}

        {/* Unified AI Insights Card: Read-only Defect Status + Class Distribution + Kernel Labels */}
        {!isUnsuccessful && (
        <View style={{
          backgroundColor: T.card,
          borderRadius: 26,
          borderWidth: 1,
          borderColor: T.line,
          padding: 16,
          gap: 16,
        }}>
          {/* Class distribution and per-kernel labels */}
          <View style={{ gap: 10 }}>
            <View style={{
              flexDirection: 'row',
              height: 10,
              borderRadius: 99,
              overflow: 'hidden',
              backgroundColor: dark ? '#1d2b23' : T.line,
              gap: 2,
            }}>
              {GRADES.map(x => {
                const pctVal = cur.classPercentages?.[x] ?? ((cur.p?.[x] || 0) * 100);
                if (pctVal <= 0.5) return null;
                return (
                  <View
                    key={x}
                    style={{
                      flex: pctVal,
                      backgroundColor: GC[x],
                      borderRadius: 99,
                    }}
                  />
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {GRADES.map(x => {
                const active = x === g;
                const col = GC[x];
                const rawCounts = cur.counts || null;
                let kCount = null;
                if (rawCounts) {
                  const foundKey = Object.keys(rawCounts).find(k => normGrade(k) === x);
                  if (foundKey !== undefined) kCount = rawCounts[foundKey];
                }
                const pctNum = cur.classPercentages?.[x] ?? (cur.p?.[x] !== undefined ? cur.p[x] * 100 : null);
                return (
                  <View key={x} style={{ alignItems: 'center', flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: col }} />
                      <Text style={{
                        color: active ? col : T.mute,
                        fontFamily: 'OpenRunde-Bold',
                        fontSize: 11.5,
                      }}>
                        {GS[x]}
                      </Text>
                    </View>
                    <Txt s={14} w={active ? '800' : '600'} c={active ? T.ink : T.mute} style={{ marginTop: 2 }}>
                      {typeof pctNum === 'number' ? `${Math.round(pctNum)}%` : 'n/a'}
                    </Txt>
                    {typeof kCount === 'number' && (
                      <Txt s={11} w="600" c={T.mute} style={{ marginTop: 1 }}>
                        {kCount} pcs
                      </Txt>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          {/* Part 3: Real Per-Kernel Classifications & Confidence Scores (only when provided by backend) */}
          {realKernels.length > 0 && (
            <>
              <View style={{ height: 1, backgroundColor: T.line }} />
              <View style={{ gap: 9 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Txt s={13.5} w="800">Detected kernels ({realKernels.length})</Txt>
                  {realKernels.length > 6 && (
                    <Pressable onPress={() => { sfx('tap'); setShowAllKernels(v => !v); }}>
                      <Txt s={12} w="700" c={T.g2}>
                        {showAllKernels ? 'Show less' : `Show all ${realKernels.length}`}
                      </Txt>
                    </Pressable>
                  )}
                </View>

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
                  {visibleKernels.map((k, idx) => {
                    const kg = normGrade(k.grade || k.class || k.label);
                    const kCol = GC[kg] || T.g2;
                    return (
                      <View
                        key={k.id ?? idx}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 12,
                          backgroundColor: dark ? '#16221c' : T.bg,
                          borderWidth: 1,
                          borderColor: kCol + '40',
                        }}
                      >
                        <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: kCol }} />
                        <Txt s={12} w="700">#{k.id ?? idx + 1} {GS[kg]}</Txt>
                        {typeof k.confidence === 'number' && (
                          <Txt s={11.5} w="600" c={T.mute}>{pc(k.confidence)}%</Txt>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            </>
          )}
        </View>
        )}

        {/* Tinted Interactive CTA: Post-Harvest Recommendations */}
        {!isUnsuccessful && (
          <Pressable
            onPress={() => { sfx('tap'); openRecommendations(cur, null, false); }}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: dark ? '#15291f' : '#e6f3ec',
              borderRadius: 22,
              borderWidth: 1,
              borderColor: T.g2 + '40',
              paddingVertical: 16,
              paddingHorizontal: 18,
              gap: 12,
              transform: [{ scale: pressed && anim ? 0.985 : 1 }],
            })}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                backgroundColor: T.g2,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Ionicons name="leaf-outline" size={20} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Txt s={15} w="800">Post-Harvest Recommendations</Txt>
                <Txt s={12.5} c={T.mute}>
                  Class-based handling &amp; storage steps
                </Txt>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={T.g2} />
          </Pressable>
        )}
      </ScrollView>

      {/* Sticky Bottom Actions */}
      <View style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: T.bg,
        borderTopWidth: 1,
        borderTopColor: T.line,
        paddingHorizontal: 18,
        paddingTop: 12,
        paddingBottom: 30,
        flexDirection: 'row',
        gap: 12,
      }}>
        <Btn t="Scan again" kind={isUnsuccessful ? 'gold' : 'sec'} onPress={openCam} />
        {!isUnsuccessful && (
          <Btn t={cur.saved && !persistError ? 'Saved · History' : 'Save result'} onPress={save} busy={saving} />
        )}
      </View>
    </View>
  );
}
