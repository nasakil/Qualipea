import MarketCard from '../components/MarketCard';
import React, { useEffect, useRef } from 'react';
import { View, Text, ScrollView, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { GC, GS, GRADES, GOLD, normGrade, pc } from '../theme';
import { Card, Txt, Bar } from '../components';
import Row from '../components/Row';
import Top from '../components/Top';
import { useApp } from '../AppContext';
import { getDaysAgo } from '../storage';

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function ScanDonutChart({ total, counts, anim }) {
  const size = 144;
  const strokeWidth = 18;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;

  const sweepAnim = useRef(new Animated.Value(anim ? 0 : 1)).current;

  useEffect(() => {
    if (!anim) {
      sweepAnim.setValue(1);
      return;
    }
    sweepAnim.setValue(0);
    Animated.timing(sweepAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [total, anim, sweepAnim]);

  const segments = [];
  if (total > 0) {
    let offsetFrac = 0;
    for (const cls of GRADES) {
      const cnt = counts[cls] || 0;
      if (cnt <= 0) continue;
      const frac = cnt / total;
      segments.push({
        cls,
        color: GC[cls],
        frac,
        offsetFrac,
      });
      offsetFrac += frac;
    }
  }

  return (
    <Animated.View style={{
      width: size,
      height: size,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: sweepAnim.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
      transform: [{ scale: sweepAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
    }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="rgba(255,255,255,0.14)"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {segments.map(seg => {
          const dashLen = seg.frac * circumference;
          const dashOffset = -seg.offsetFrac * circumference;
          return (
            <Circle
              key={seg.cls}
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={seg.color}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={`${dashLen} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="butt"
            />
          );
        })}
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontSize: 32, fontFamily: 'OpenRunde-Bold', letterSpacing: -0.8 }}>
          {total}
        </Text>
        <Text style={{ color: '#ffffffb8', fontSize: 11.5, fontFamily: 'OpenRunde-Semibold', marginTop: -2 }}>
          {total === 1 ? 'scan' : 'scans'}
        </Text>
      </View>
    </Animated.View>
  );
}

export default function Dashboard() {
  const { T, hist, anim } = useApp();
  const now = Date.now();
  const c = { 'Extra Class': 0, 'Class I': 0, 'Class II': 0, 'Defect': 0 };
  const cf = { 'Extra Class': [], 'Class I': [], 'Class II': [], 'Defect': [] };
  const days = [0, 0, 0, 0, 0, 0, 0];
  let gradedTotal = 0;

  hist.forEach(h => {
    const finalGradeRaw = h.x || h.g;
    if (finalGradeRaw) {
      const g = normGrade(finalGradeRaw);
      c[g]++;
      gradedTotal++;
      if (typeof h.c === 'number' && Number.isFinite(h.c)) {
        cf[g].push(h.c);
      }
    }
    const daysAgo = getDaysAgo(h, now);
    if (daysAgo >= 0 && daysAgo <= 6) {
      days[6 - daysAgo]++;
    }
  });

  const av = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const fl = hist.filter(h => h.r);
  const mx = Math.max(1, ...days);
  const weekTotal = days.reduce((a, b) => a + b, 0);

  const todayIdx = new Date(now).getDay();
  const labels = days.map((_, i) => (i === 6 ? 'Today' : DAY_LABELS[(todayIdx - (6 - i) + 7) % 7]));

  const barGrow = useRef(new Animated.Value(anim ? 0 : 1)).current;
  useEffect(() => {
    if (!anim) {
      barGrow.setValue(1);
      return;
    }
    barGrow.setValue(0);
    Animated.timing(barGrow, {
      toValue: 1,
      duration: 520,
      useNativeDriver: false,
    }).start();
  }, [hist.length, weekTotal, anim, barGrow]);

  const allConfs = hist.map(h => h.c).filter(v => typeof v === 'number' && Number.isFinite(v));
  const avgAllConf = av(allConfs);
  const topCount = c['Extra Class'] + c['Class I'];
  const denom = gradedTotal || 1;

  const kpis = [
    [avgAllConf !== null ? pc(avgAllConf) + '%' : 'n/a', 'Avg conf.', 'checkmark-circle-outline', T.g2],
    [gradedTotal ? pc(topCount / denom) + '%' : '0%', 'Extra / I', 'ribbon-outline', GC['Extra Class']],
    [String(fl.length), 'To review', 'flag-outline', fl.length ? GC['Class II'] : T.mute],
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: T.bg }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 145 }}
      showsVerticalScrollIndicator={false}
    >
      <Top title="Dashboard" />
      <MarketCard />

      {/* Total Scans Card with Animated Donut Chart */}
      <LinearGradient
        colors={T.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 30, padding: 20 }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <View>
            <Text style={{ color: '#ffffffb8', fontSize: 13.5, fontFamily: 'OpenRunde-Semibold' }}>Total scans</Text>
            <Text style={{ color: '#fff', fontSize: 20, fontFamily: 'OpenRunde-Bold', marginTop: 2 }}>
              Scan Distribution
            </Text>
          </View>
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.12)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.16)',
            borderRadius: 16,
            paddingHorizontal: 12,
            paddingVertical: 8,
            alignItems: 'flex-end',
          }}>
            <Text style={{ color: '#ffffffb8', fontSize: 11, fontFamily: 'OpenRunde-Semibold' }}>Avg scans</Text>
            <Text style={{ color: '#fff', fontSize: 17, fontFamily: 'OpenRunde-Bold', marginTop: 1 }}>
              {(weekTotal / 7).toFixed(1)}
              <Text style={{ fontSize: 11.5, color: '#ffffffb8', fontFamily: 'OpenRunde-Medium' }}> / day</Text>
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <ScanDonutChart total={gradedTotal} counts={c} anim={anim} />

          <View style={{ flex: 1, gap: 9 }}>
            {GRADES.map(x => {
              const cnt = c[x];
              const pctVal = gradedTotal > 0 ? Math.round((cnt / gradedTotal) * 100) : 0;
              return (
                <View key={x} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
                    <View style={{ width: 9, height: 9, borderRadius: 4.5, backgroundColor: GC[x] }} />
                    <Text numberOfLines={1} style={{ color: '#ffffffe6', fontSize: 12.5, fontFamily: 'OpenRunde-SemiBold', fontWeight: '600' }}>
                      {x === 'Extra Class' ? 'Ex. Class' : x}
                    </Text>
                  </View>
                  <Text style={{ color: '#fff', fontSize: 12.5, fontFamily: 'OpenRunde-Bold', marginLeft: 6 }}>
                    {cnt} <Text style={{ color: '#ffffff99', fontFamily: 'OpenRunde-Medium', fontSize: 11.5 }}>({pctVal}%)</Text>
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </LinearGradient>

      <View style={{ flexDirection: 'row', gap: 10, marginVertical: 14 }}>
        {kpis.map(([val, label, ic, col]) => (
          <Card key={label} style={{ flex: 1, padding: 14, borderWidth: 1, borderColor: T.line }}>
            <View style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              backgroundColor: col + '22',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
            }}>
              <Ionicons name={ic} size={17} color={col} />
            </View>
            <Txt s={22} w="800">{val}</Txt>
            <Txt s={12} c={T.mute} style={{ marginTop: 2 }}>{label}</Txt>
          </Card>
        ))}
      </View>

      <Card style={{ borderWidth: 1, borderColor: T.line }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt s={16} w="700">Last 7 days</Txt>
          <Txt s={12.5} c={T.mute}>{weekTotal} scans</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 132, gap: 8, marginTop: 14 }}>
          {days.map((d, i) => {
            const targetH = d ? Math.max(14, (d / mx) * 86) : 6;
            const animatedH = barGrow.interpolate({ inputRange: [0, 1], outputRange: [4, targetH] });
            const isToday = i === 6;
            return (
              <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                <Text style={{
                  fontSize: 11,
                  fontFamily: 'OpenRunde-Bold',
                  color: d ? (isToday ? GOLD : T.ink) : 'transparent',
                  marginBottom: 4,
                }}>
                  {d}
                </Text>
                <Animated.View style={{
                  width: '100%',
                  maxWidth: 28,
                  height: animatedH,
                  borderRadius: 8,
                  backgroundColor: d ? (isToday ? GOLD : GC['Extra Class']) : T.line,
                }} />
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 10.5,
                    fontWeight: isToday ? '700' : '500',
                    color: isToday ? T.ink : T.mute,
                    marginTop: 7,
                  }}
                >
                  {labels[i]}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>

      <Txt s={19} w="700" style={{ marginTop: 22, marginBottom: 10 }}>Confidence by class</Txt>
      <Card style={{ borderWidth: 1, borderColor: T.line }}>
        {GRADES.map(x => {
          const avgClassConf = av(cf[x]);
          return (
            <View key={x} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 7 }}>
              <View style={{
                minWidth: 30,
                height: 26,
                paddingHorizontal: 6,
                borderRadius: 8,
                backgroundColor: GC[x] + '22',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Text style={{ color: GC[x], fontFamily: 'OpenRunde-Bold', fontSize: 11.5 }}>{GS[x]}</Text>
              </View>
              <Txt s={13} w="600" style={{ width: 74 }}>{x === 'Extra Class' ? 'Ex. Class' : x}</Txt>
              <View style={{ flex: 1 }}><Bar v={avgClassConf || 0} c={GC[x]} h={8} /></View>
              <Txt s={13} w="700" style={{ width: 38, textAlign: 'right' }}>
                {avgClassConf !== null ? pc(avgClassConf) + '%' : 'n/a'}
              </Txt>
            </View>
          );
        })}
      </Card>

      <Txt s={19} w="700" style={{ marginTop: 22, marginBottom: 10 }}>Needs expert review</Txt>
      {fl.length ? (
        fl.map(h => {
          const idx = hist.findIndex(item => item.id === h.id);
          return <Row key={h.id} h={h} i={idx >= 0 ? idx : 0} />;
        })
      ) : (
        <Card style={{ borderWidth: 1, borderColor: T.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Ionicons name="checkmark-circle-outline" size={22} color={GC['Extra Class']} />
          <Txt c={T.mute}>All scans look confident. None flagged.</Txt>
        </Card>
      )}
    </ScrollView>
  );
}
