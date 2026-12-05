import { GRADES, parseValidGrade } from './theme';

export const APP_TAGLINE = 'Spanish Peanut Kernels Grading and Post-Harvest Recommendations';

/**
 * Configurable application-level defect warning threshold (%).
 * Proposed initial threshold for team validation: 1%.
 */
export const DEFECT_WARNING_THRESHOLD_PCT = 1;

export const DEFECT_WARNING_MESSAGE =
  'Defective kernels detected. Re-sort the sample and scan again before proceeding.';

/**
 * Normalizes a raw counts object into the 4 supported classes.
 * Rejects invalid/unknown keys instead of silently mapping them to a valid class.
 */
export function normalizeClassCounts(rawCounts) {
  if (!rawCounts || typeof rawCounts !== 'object') {
    return { counts: null, invalidLabels: [] };
  }
  const counts = {
    'Extra Class': 0,
    'Class I': 0,
    'Class II': 0,
    'Defect': 0,
  };
  const invalidLabels = [];
  let hasAnyValidKey = false;

  for (const [rawKey, rawVal] of Object.entries(rawCounts)) {
    const parsed = parseValidGrade(rawKey);
    if (!parsed) {
      invalidLabels.push(String(rawKey));
      continue;
    }
    const num = Number(rawVal);
    if (!Number.isFinite(num) || num < 0) continue;
    counts[parsed] += Math.round(num);
    hasAnyValidKey = true;
  }

  return {
    counts: hasAnyValidKey ? counts : null,
    invalidLabels,
  };
}

/**
 * Tallies valid kernel detections into class counts.
 */
export function tallyKernelCounts(kernels) {
  if (!Array.isArray(kernels)) return null;
  const counts = {
    'Extra Class': 0,
    'Class I': 0,
    'Class II': 0,
    'Defect': 0,
  };
  for (const k of kernels) {
    if (!k || typeof k !== 'object') continue;
    const rawLabel = k.grade ?? k.class ?? k.label ?? k.predicted_class ?? k.prediction;
    const parsed = parseValidGrade(rawLabel);
    if (parsed) counts[parsed] += 1;
  }
  return counts;
}

/**
 * Single authoritative Dominant-Class Grading Algorithm.
 *
 * Rules:
 * - Total Valid Kernel Count = sum of counts across Extra Class, Class I, Class II, Defect
 * - Class Percentage = (Class Kernel Count / Total Valid Kernel Count) * 100
 * - Dominant classification = class with highest valid detected kernel count
 * - If two or more classes tie for highest count -> ambiguous result, recommend rescan
 * - If total valid kernels === 0 -> unsuccessful scan (no grade assigned)
 * - Defect Rate = (Defect Count / Total Valid Kernel Count) * 100
 * - If Defect Rate >= DEFECT_WARNING_THRESHOLD_PCT -> defectWarning = true, recommend rescan
 */
export function evaluateSampleGrading({ counts: rawCounts = null, kernels = null, avgConfidence = null } = {}) {
  const { counts: normalizedFromMap, invalidLabels } = normalizeClassCounts(rawCounts);
  const counts = normalizedFromMap || (Array.isArray(kernels) ? tallyKernelCounts(kernels) : null);

  const validConf =
    typeof avgConfidence === 'number' && Number.isFinite(avgConfidence)
      ? Math.max(0, Math.min(1, avgConfidence))
      : null;

  if (!counts) {
    return {
      countsAvailable: false,
      counts: null,
      invalidLabels,
      totalKernels: null,
      classPercentages: null,
      dominantClass: null,
      dominantClassShare: null,
      tiedClasses: [],
      isAmbiguous: false,
      isUnsuccessful: false,
      avgConfidence: validConf,
      defectCount: null,
      defectRate: null,
      defectWarning: false,
      rescanRecommended: false,
      status: 'unavailable',
    };
  }

  const totalKernels = GRADES.reduce((sum, cls) => sum + (counts[cls] || 0), 0);

  if (totalKernels <= 0) {
    return {
      countsAvailable: true,
      counts,
      invalidLabels,
      totalKernels: 0,
      classPercentages: { 'Extra Class': 0, 'Class I': 0, 'Class II': 0, 'Defect': 0 },
      dominantClass: null,
      dominantClassShare: 0,
      tiedClasses: [],
      isAmbiguous: false,
      isUnsuccessful: true,
      avgConfidence: validConf,
      defectCount: 0,
      defectRate: null,
      defectWarning: false,
      rescanRecommended: true,
      status: 'unsuccessful',
    };
  }

  const classPercentages = {};
  let maxCount = -1;
  for (const cls of GRADES) {
    const cnt = counts[cls] || 0;
    classPercentages[cls] = Math.round((cnt / totalKernels) * 10000) / 100;
    if (cnt > maxCount) maxCount = cnt;
  }

  const tiedClasses = GRADES.filter(cls => (counts[cls] || 0) === maxCount && maxCount > 0);
  const isAmbiguous = tiedClasses.length > 1;
  const dominantClass = !isAmbiguous && tiedClasses.length === 1 ? tiedClasses[0] : null;
  const dominantClassShare = Math.round((maxCount / totalKernels) * 10000) / 100;

  const defectCount = counts['Defect'] || 0;
  const defectRate = Math.round((defectCount / totalKernels) * 10000) / 100;
  const defectWarning = defectRate >= DEFECT_WARNING_THRESHOLD_PCT;
  const rescanRecommended = isAmbiguous || defectWarning;

  return {
    countsAvailable: true,
    counts,
    invalidLabels,
    totalKernels,
    classPercentages,
    dominantClass,
    dominantClassShare,
    tiedClasses,
    isAmbiguous,
    isUnsuccessful: false,
    avgConfidence: validConf,
    defectCount,
    defectRate,
    defectWarning,
    rescanRecommended,
    status: isAmbiguous ? 'ambiguous' : 'graded',
  };
}
