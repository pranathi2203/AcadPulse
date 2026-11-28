/**
 * Pure academic calculation utilities.
 * Supports:
 * - Configurable institutional grading scales (10-point and 4-point)
 * - Per-subject dynamic assessment structures (assignment, quiz, midterm, endsem, practical)
 * - Attendance percentage & < 75% advisory calculations
 * - 3-mode SGPA & CGPA calculations (automatic, manual, hybrid) without overwriting manual values
 */

export const ASSESSMENT_KEYS = [
  { key: 'assignment', label: 'Assignments' },
  { key: 'quiz', label: 'Quizzes' },
  { key: 'midterm', label: 'Midterm' },
  { key: 'endsem', label: 'End-Semester' },
  { key: 'practical', label: 'Practical / Lab' },
]

export const DEFAULT_ASSESSMENTS = {
  assignment: { enabled: true, obtained: 0, max: 20, weightage: 15 },
  quiz: { enabled: true, obtained: 0, max: 10, weightage: 10 },
  midterm: { enabled: true, obtained: 0, max: 30, weightage: 25 },
  endsem: { enabled: true, obtained: 0, max: 100, weightage: 50 },
  practical: { enabled: false, obtained: 0, max: 50, weightage: 0 },
}

export const DEFAULT_GRADING_RULES = {
  scale: '10-point', // '10-point' | '4-point'
  passThreshold: 40,
  cutoffs10: [
    { min: 90, letter: 'O', point: 10, label: 'Outstanding' },
    { min: 80, letter: 'A+', point: 9, label: 'Excellent' },
    { min: 70, letter: 'A', point: 8, label: 'Very Good' },
    { min: 60, letter: 'B+', point: 7, label: 'Good' },
    { min: 50, letter: 'B', point: 6, label: 'Above Average' },
    { min: 40, letter: 'C', point: 5, label: 'Average' },
    { min: 0, letter: 'F', point: 0, label: 'Fail' },
  ],
  cutoffs4: [
    { min: 90, letter: 'A', point: 4.0, label: 'Excellent' },
    { min: 80, letter: 'A-', point: 3.7, label: 'Very Good' },
    { min: 70, letter: 'B+', point: 3.3, label: 'Good' },
    { min: 60, letter: 'B', point: 3.0, label: 'Above Average' },
    { min: 50, letter: 'C', point: 2.0, label: 'Average' },
    { min: 40, letter: 'D', point: 1.0, label: 'Pass' },
    { min: 0, letter: 'F', point: 0.0, label: 'Fail' },
  ],
}

export function getGradeInfo(percentage, gradingRules = DEFAULT_GRADING_RULES) {
  const rules =
    gradingRules?.scale === '4-point'
      ? gradingRules.cutoffs4 || DEFAULT_GRADING_RULES.cutoffs4
      : gradingRules?.cutoffs10 || DEFAULT_GRADING_RULES.cutoffs10

  const sorted = [...rules].sort((a, b) => b.min - a.min)
  return sorted.find((row) => percentage >= row.min) || sorted[sorted.length - 1]
}

export function getSubjectTotals(subject, gradingRules = DEFAULT_GRADING_RULES) {
  const assessments = subject.assessments || {}
  let rawObtained = 0
  let rawMax = 0
  let weightedScore = 0
  let totalWeightage = 0

  for (const { key } of ASSESSMENT_KEYS) {
    const comp = assessments[key]
    if (!comp || !comp.enabled) continue

    const obtained = Number(comp.obtained) || 0
    const max = Number(comp.max) || 0
    const weightage = Number(comp.weightage) || 0

    rawObtained += obtained
    rawMax += max
    totalWeightage += weightage

    if (max > 0 && weightage > 0) {
      weightedScore += (obtained / max) * weightage
    }
  }

  let percentage = 0
  if (totalWeightage > 0) {
    percentage = Math.round(((weightedScore / totalWeightage) * 100) * 10) / 10
  } else if (rawMax > 0) {
    percentage = Math.round(((rawObtained / rawMax) * 100) * 10) / 10
  }

  const grade = getGradeInfo(percentage, gradingRules)
  const attended = Number(subject.attendedClasses) || 0
  const total = Number(subject.totalClasses) || 0
  const missedClasses = Math.max(0, total - attended)
  const attendancePercentage = total > 0 ? Math.round((attended / total) * 1000) / 10 : 0

  return {
    obtained: Math.round(rawObtained * 10) / 10,
    maximum: Math.round(rawMax * 10) / 10,
    totalWeightage,
    percentage,
    grade,
    attendedClasses: attended,
    totalClasses: total,
    missedClasses,
    attendancePercentage,
  }
}

export function calculateSGPAFromSubjects(subjects = [], gradingRules = DEFAULT_GRADING_RULES) {
  if (!subjects.length) return 0
  let totalCredits = 0
  let weightedPoints = 0

  for (const subject of subjects) {
    const credits = Number(subject.credits) || 0
    if (credits <= 0) continue
    const { grade } = getSubjectTotals(subject, gradingRules)
    totalCredits += credits
    weightedPoints += grade.point * credits
  }

  return totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : 0
}

/**
 * Computes per-semester effective SGPA and overall CGPA across the 3 modes:
 * - 'automatic': always uses subject-calculated SGPA
 * - 'manual': always uses manually entered SGPA / CGPA
 * - 'hybrid': uses manual SGPA if entered for a semester, otherwise subject-calculated SGPA
 *
 * Manual values (`manualSgpa`, `manualCgpa`) are never mutated or overwritten.
 */
export function computeAcademicSummary(student, gradingRules = DEFAULT_GRADING_RULES) {
  const subjects = student?.subjects || []
  const semesterRecords = student?.semesterRecords || []
  const mode = student?.gpaSettings?.mode || 'hybrid'
  const manualCgpa = student?.gpaSettings?.manualCgpa

  // Collect all semester numbers mentioned in either semesterRecords or subjects
  const semNumbers = Array.from(
    new Set([
      ...semesterRecords.map((r) => Number(r.semester)),
      ...subjects.map((s) => Number(s.semester)),
      Number(student?.currentSemester || 1),
    ]),
  )
    .filter((n) => !Number.isNaN(n) && n > 0)
    .sort((a, b) => a - b)

  const semesters = semNumbers.map((semNum) => {
    const rec = semesterRecords.find((r) => Number(r.semester) === semNum)
    const semSubjects = subjects.filter((s) => Number(s.semester) === semNum)
    const subjectCredits = semSubjects.reduce((sum, s) => sum + (Number(s.credits) || 0), 0)
    const autoSgpa = semSubjects.length ? calculateSGPAFromSubjects(semSubjects, gradingRules) : null
    const manualSgpa =
      rec?.manualSgpa !== null && rec?.manualSgpa !== undefined && rec?.manualSgpa !== ''
        ? Number(rec.manualSgpa)
        : null

    let effectiveSgpa = 0
    let source = 'none'

    if (mode === 'automatic') {
      effectiveSgpa = autoSgpa ?? 0
      source = autoSgpa !== null ? 'automatic' : 'none'
    } else if (mode === 'manual') {
      effectiveSgpa = manualSgpa ?? 0
      source = manualSgpa !== null ? 'manual' : 'none'
    } else {
      // hybrid
      if (manualSgpa !== null) {
        effectiveSgpa = manualSgpa
        source = 'manual'
      } else if (autoSgpa !== null) {
        effectiveSgpa = autoSgpa
        source = 'automatic'
      }
    }

    const credits = subjectCredits > 0 ? subjectCredits : Number(rec?.credits) || 0
    const attendance = calculateAverageAttendance(semSubjects)

    return {
      semester: semNum,
      label: `Sem ${semNum}`,
      term: rec?.term || `Semester ${semNum}`,
      credits,
      autoSgpa,
      manualSgpa,
      sgpa: effectiveSgpa,
      source,
      attendanceRate: attendance,
      subjectCount: semSubjects.length,
    }
  })

  // Calculate automatic CGPA across semesters that have valid SGPA & credits
  let weightedSum = 0
  let totalCredits = 0
  for (const sem of semesters) {
    if (sem.source !== 'none' && sem.credits > 0) {
      weightedSum += sem.sgpa * sem.credits
      totalCredits += sem.credits
    }
  }
  const computedCgpa = totalCredits > 0 ? Number((weightedSum / totalCredits).toFixed(2)) : 0
  const hasManualCgpa =
    manualCgpa !== null && manualCgpa !== undefined && manualCgpa !== '' && !Number.isNaN(Number(manualCgpa))

  let effectiveCgpa = computedCgpa
  let cgpaSource = 'calculated'

  if (mode === 'manual') {
    effectiveCgpa = hasManualCgpa ? Number(manualCgpa) : computedCgpa
    cgpaSource = hasManualCgpa ? 'manual' : 'calculated'
  } else if (mode === 'hybrid' && hasManualCgpa) {
    effectiveCgpa = Number(manualCgpa)
    cgpaSource = 'manual'
  }

  const currentSemRecord =
    semesters.find((s) => s.semester === Number(student?.currentSemester)) ||
    semesters[semesters.length - 1]

  return {
    mode,
    semesters,
    currentSgpa: currentSemRecord?.sgpa ?? 0,
    currentSgpaSource: currentSemRecord?.source ?? 'none',
    autoCgpa: computedCgpa,
    manualCgpa: hasManualCgpa ? Number(manualCgpa) : null,
    cgpa: effectiveCgpa,
    cgpaSource,
    totalCredits,
  }
}

export function calculateAverageAttendance(subjects = []) {
  if (!subjects.length) return 0
  let attended = 0
  let total = 0

  for (const subject of subjects) {
    attended += Number(subject.attendedClasses) || 0
    total += Number(subject.totalClasses) || 0
  }

  return total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0
}

export function getAttendanceStatus(percentage, threshold = 75) {
  if (percentage >= 85) {
    return {
      label: 'Excellent',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      barClass: 'from-emerald-400 to-cyan-400',
    }
  }
  if (percentage >= threshold) {
    return {
      label: 'Safe',
      badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
      barClass: 'from-blue-500 to-purple-500',
    }
  }
  return {
    label: 'Low (<75%)',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    barClass: 'from-rose-500 to-amber-500',
  }
}

export function getClassesNeededForThreshold(attended, total, threshold = 75) {
  const target = threshold / 100
  if (total === 0 || attended / total >= target) return 0
  const needed = Math.ceil((target * total - attended) / (1 - target))
  return Math.max(0, needed)
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

// ─────────────────────────────────────────────────────────────────────────────
// Backward-compatible aliases so old pages do not crash while they are
// being migrated to the new computeAcademicSummary / data-shape API.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * calculateCGPA — alias over computeAcademicSummary.
 * Accepts both the NEW student object and the OLD array-of-semesters shape:
 *   calculateCGPA(student)                 ← new shape
 *   calculateCGPA(student.semesterRecords) ← old shape (array)
 */
export function calculateCGPA(studentOrSemesters, gradingRules = DEFAULT_GRADING_RULES) {
  // If an array is passed, treat it as a plain list of semester records with manualSgpa
  if (Array.isArray(studentOrSemesters)) {
    const sems = studentOrSemesters
    let weightedSum = 0
    let totalCredits = 0
    for (const sem of sems) {
      const sgpa = Number(sem.sgpa ?? sem.manualSgpa ?? 0)
      const credits = Number(sem.credits) || 0
      if (credits > 0 && sgpa > 0) {
        weightedSum += sgpa * credits
        totalCredits += credits
      }
    }
    return totalCredits > 0 ? Number((weightedSum / totalCredits).toFixed(2)) : 0
  }
  // Otherwise, treat it as a full student object
  const summary = computeAcademicSummary(studentOrSemesters, gradingRules)
  return summary.cgpa
}

/**
 * getTotalCredits — alias accepting both old array-of-semesters and new student object.
 */
export function getTotalCredits(studentOrSemesters) {
  if (Array.isArray(studentOrSemesters)) {
    return studentOrSemesters.reduce((sum, sem) => sum + (Number(sem.credits) || 0), 0)
  }
  const summary = computeAcademicSummary(studentOrSemesters)
  return summary.totalCredits
}
