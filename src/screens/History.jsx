import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GR, GC, GRADES, normGrade, fmtConf } from '../theme';
import { Card, Txt, Btn } from '../components';
import Row from '../components/Row';
import Top from '../components/Top';
import { useApp } from '../AppContext';
import { getDayBucket, formatScanTime } from '../storage';
import { sfx } from '../sound';

const PAGE_SIZE = 10;

export default function History() {
  const { T, dark, filt, setFilt, hist, startScan, toast, anim, persistError, retryPersist } = useApp();
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [filt]);

  const now = Date.now();
  const baseFiltered = hist.filter(h => {
    const g = h.g ? normGrade(h.g) : null;
    if (filt === 'All' || filt === 'Oldest') return true;
    if (filt === 'Today') return getDayBucket(h, now) === 0;
    if (filt === 'Flagged') return Boolean(h.r);
    return g === filt;
  });
  const l = filt === 'Oldest' ? [...baseFiltered].reverse() : baseFiltered;

  const totalFiltered = l.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const visibleList = l.slice(pageStart, pageStart + PAGE_SIZE);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const n = { 'Extra Class': 0, 'Class I': 0, 'Class II': 0, 'Defect': 0 };
  let flagged = 0, todayCount = 0;
  hist.forEach(h => {
    if (h.g) n[normGrade(h.g)]++;
    if (h.r) flagged++;
    if (getDayBucket(h, now) === 0) todayCount++;
  });

  const counts = { All: hist.length, Today: todayCount, Oldest: hist.length, ...n, Flagged: flagged };

  const exportSummary = async () => {
    if (!hist.length) {
      toast('No scans to export');
      return;
    }
    sfx('tap');
    const confValues = hist.map(h => h.c).filter(v => typeof v === 'number' && Number.isFinite(v));
    const avgConfStr = confValues.length
      ? `${Math.round((confValues.reduce((a, b) => a + b, 0) / confValues.length) * 100)}%`
      : 'n/a';
    const lines = [
      'QualiPea Batch Grading Report',
      `Total scans: ${hist.length}`,
      GRADES.map(k => `${k}: ${n[k]}`).join(' | '),
      `Avg confidence: ${avgConfStr} | Flagged for review: ${flagged}`,
      '',
      'All scans:',
      ...hist.map((h, i) => {
        const label = h.x || (h.g ? normGrade(h.g) : 'Ambiguous');
        const orig = h.x && h.g ? ` (model: ${normGrade(h.g)})` : '';
        return `${i + 1}. ${label}${orig} — ${fmtConf(h.c)}${h.r ? ' [Review]' : ''} (${formatScanTime(h, now)})`;
      }),
    ];
    try {
      await Share.share({ message: lines.join('\n'), title: 'QualiPea Batch Report' });
    } catch (_) { }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: T.bg }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 145 }}
      showsVerticalScrollIndicator={false}
    >
      <Top
        title="History"
        right={
          hist.length ? (
            <Pressable
              onPress={exportSummary}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 15,
                backgroundColor: T.card,
                borderWidth: 1,
                borderColor: T.line,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ scale: pressed && anim ? 0.94 : 1 }],
              })}
            >
              <Ionicons name="share-outline" size={21} color={T.ink} />
            </Pressable>
          ) : null
        }
      />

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
          marginBottom: 12,
        }}>
          <Ionicons name="cloud-offline-outline" size={18} color={GC.C} />
          <Txt s={12.5} w="600" style={{ flex: 1 }}>Local save pending. Tap retry to store history.</Txt>
          <Pressable
            onPress={() => { sfx('tap'); retryPersist(); }}
            style={{ paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, backgroundColor: GC.C }}
          >
            <Text style={{ color: '#fff', fontFamily: 'OpenRunde-Bold', fontSize: 12 }}>Retry</Text>
          </Pressable>
        </View>
      )}

      {/* Aligned Summary & Class Distribution Card */}
      <Card style={{ borderWidth: 1, borderColor: T.line, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Txt s={34} w="800">{hist.length}</Txt>
            <Txt s={14} c={T.mute} w="600">total scans</Txt>
          </View>
          {totalFiltered > 0 && (
            <Txt s={12.5} c={T.mute} w="600">
              Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, totalFiltered)} of {totalFiltered}
            </Txt>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 4, height: 10, borderRadius: 99, overflow: 'hidden', backgroundColor: dark ? '#1d2b23' : T.line }}>
          {hist.length > 0 && GRADES.map(x => {
            if (!n[x]) return null;
            return <View key={x} style={{ flex: n[x], backgroundColor: GC[x], borderRadius: 99 }} />;
          })}
        </View>

        <View style={{ gap: 8 }}>
          {[[GRADES[0], GRADES[1]], [GRADES[2], GRADES[3]]].map((pair, rIdx) => (
            <View key={rIdx} style={{ flexDirection: 'row', gap: 10 }}>
              {pair.map(x => (
                <View
                  key={x}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: dark ? '#141e19' : T.bg,
                    borderRadius: 12,
                    paddingHorizontal: 11,
                    paddingVertical: 8,
                    borderWidth: 1,
                    borderColor: T.line,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
                    <View style={{ width: 9, height: 9, borderRadius: 4.5, backgroundColor: GC[x] }} />
                    <Txt s={12.5} w="600" style={{ flexShrink: 1 }}>{x}</Txt>
                  </View>
                  <Txt s={13.5} w="800" c={GC[x]} style={{ marginLeft: 8 }}>{n[x]}</Txt>
                </View>
              ))}
            </View>
          ))}
        </View>
      </Card>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 14 }}>
        {['All', 'Today', ...GRADES, 'Flagged', 'Oldest'].map(f => {
          const active = filt === f;
          const label = f === 'Oldest' ? 'Oldest first' : f;
          return (
            <Pressable
              key={f}
              onPress={() => { sfx('tap'); setFilt(f); }}
              style={({ pressed }) => ({
                paddingHorizontal: 15,
                paddingVertical: 9,
                borderRadius: 99,
                marginRight: 8,
                backgroundColor: active ? GR : T.card,
                borderWidth: 1,
                borderColor: active ? T.g2 : T.line,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                transform: [{ scale: pressed && anim ? 0.96 : 1 }],
              })}
            >
              <Text style={{ fontFamily: 'OpenRunde-Bold', fontSize: 13.5, color: active ? '#fff' : T.mute }}>{label}</Text>
              <Text style={{ fontFamily: 'OpenRunde-Bold', fontSize: 12, color: active ? 'rgba(255,255,255,0.75)' : T.mute }}>
                {counts[f]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {[['Today', 0], ['Yesterday', 1], ['Earlier', 2]].map(([k, d]) => {
        const g = visibleList.filter(h => getDayBucket(h, now) === d);
        if (!g.length) return null;
        return (
          <View key={k}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, marginBottom: 8 }}>
              <Txt w="700" c={T.mute}>{k}</Txt>
              <Txt c={T.mute}>{g.length}</Txt>
            </View>
            {g.map(h => {
              const idx = hist.findIndex(item => item.id === h.id);
              return <Row key={h.id} h={h} i={idx >= 0 ? idx : 0} />;
            })}
          </View>
        );
      })}

      {/* Pagination Controls */}
      {totalFiltered > PAGE_SIZE && (
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 8,
          marginBottom: 8,
          backgroundColor: T.card,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: T.line,
          paddingHorizontal: 12,
          paddingVertical: 10,
        }}>
          <Pressable
            disabled={safePage <= 1}
            onPress={() => { sfx('tap'); setPage(p => Math.max(1, p - 1)); }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 12,
              backgroundColor: safePage <= 1 ? 'transparent' : (dark ? '#1a2820' : T.bg),
              opacity: safePage <= 1 ? 0.4 : 1,
            }}
          >
            <Ionicons name="chevron-back" size={16} color={T.ink} />
            <Txt s={13} w="700">Previous</Txt>
          </Pressable>

          <Txt s={12.5} w="700" c={T.mute}>
            Page {safePage} of {totalPages}
          </Txt>

          <Pressable
            disabled={safePage >= totalPages}
            onPress={() => { sfx('tap'); setPage(p => Math.min(totalPages, p + 1)); }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 12,
              backgroundColor: safePage >= totalPages ? 'transparent' : (dark ? '#1a2820' : T.bg),
              opacity: safePage >= totalPages ? 0.4 : 1,
            }}
          >
            <Txt s={13} w="700">Next</Txt>
            <Ionicons name="chevron-forward" size={16} color={T.ink} />
          </Pressable>
        </View>
      )}

      {!l.length && (
        <Card style={{
          marginTop: 12,
          paddingVertical: 32,
          paddingHorizontal: 22,
          alignItems: 'center',
          gap: 10,
          borderWidth: 1,
          borderColor: T.line,
        }}>
          <View style={{
            width: 56,
            height: 56,
            borderRadius: 20,
            backgroundColor: T.g2 + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 4,
          }}>
            <Ionicons name={hist.length ? 'filter-outline' : 'camera-outline'} size={26} color={T.g2} />
          </View>
          <Txt s={18} w="800" style={{ textAlign: 'center' }}>
            {hist.length ? `No ${filt === 'Flagged' ? 'flagged' : filt} scans` : 'No scans saved yet'}
          </Txt>
          <Txt s={14} c={T.mute} style={{ textAlign: 'center', maxWidth: 250, lineHeight: 20 }}>
            {hist.length
              ? 'Try switching filters to view your other saved kernel grades.'
              : 'Capture a peanut kernel to see its grade, photo, and confidence score here.'}
          </Txt>
          <View style={{ flexDirection: 'row', marginTop: 10, width: '100%' }}>
            {hist.length ? (
              <Btn t="Show all scans" kind="sec" onPress={() => setFilt('All')} />
            ) : (
              <Btn t="Start a scan" kind="gold" icon="scan-outline" onPress={startScan} />
            )}
          </View>
        </Card>
      )}
    </ScrollView>
  );
}
