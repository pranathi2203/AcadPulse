import { jsPDF } from 'jspdf'
import {
  calculateAverageAttendance,
  computeAcademicSummary,
  getSubjectTotals,
} from './academicCalculations'

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function escapeCsv(value) {
  const str = String(value ?? '')
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function exportStudentCsv(student, gradingRules) {
  if (!student) return
  const summary = computeAcademicSummary(student, gradingRules)

  const headers = [
    'Semester',
    'Subject Code',
    'Subject Name',
    'Category',
    'Credits',
    'Classes Attended',
    'Total Classes',
    'Missed Classes',
    'Attendance %',
    'Weighted Marks %',
    'Grade',
    'Grade Point',
  ]

  const rows = (student.subjects || []).map((subject) => {
    const totals = getSubjectTotals(subject, gradingRules)
    return [
      subject.semester,
      subject.code,
      subject.name,
      subject.category,
      subject.credits,
      totals.attendedClasses,
      totals.totalClasses,
      totals.missedClasses,
      totals.attendancePercentage,
      totals.percentage,
      totals.grade.letter,
      totals.grade.point,
    ]
  })

  const metaRows = [
    ['Student Name', student.fullName],
    ['Roll Number', student.rollNumber],
    ['Branch', student.branch],
    ['Academic Year', student.academicYear],
    ['Current Semester', student.currentSemester],
    ['Effective CGPA', summary.cgpa],
    ['Current SGPA', summary.currentSgpa],
    ['Record Type', student.isDemo ? 'DEMO DATA (Preview Only)' : 'Student Academic Record'],
    [],
    headers,
    ...rows,
  ]

  const csvContent = metaRows.map((row) => row.map(escapeCsv).join(',')).join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const safeRoll = (student.rollNumber || 'student').replace(/[^a-zA-Z0-9_-]/g, '_')
  triggerDownload(blob, `${safeRoll}_academic_records.csv`)
}

export function downloadStudentPdfReport(student, gradingRules) {
  if (!student) return
  const summary = computeAcademicSummary(student, gradingRules)
  const avgAttendance = calculateAverageAttendance(student.subjects || [])

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
  let y = 48

  // Header
  doc.setFillColor(15, 23, 42)
  doc.rect(0, 0, 595, 96, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(18)
  doc.text('Student Academic Tracker — Academic Report', 40, 42)

  doc.setFontSize(10)
  doc.setTextColor(196, 181, 253)
  doc.text(
    student.isDemo
      ? 'DEMO DATA PREVIEW — NOT A REAL STUDENT RECORD'
      : `Generated on ${new Date().toLocaleDateString()}`,
    40,
    64,
  )

  y = 124
  doc.setTextColor(15, 23, 42)
  doc.setFontSize(13)
  doc.text('Student Profile Summary', 40, y)
  y += 18

  doc.setFontSize(10)
  doc.setTextColor(51, 65, 85)
  const profileLines = [
    `Name: ${student.fullName || '-'}    |    Roll No: ${student.rollNumber || '-'}`,
    `Email: ${student.email || '-'}    |    Branch: ${student.branch || '-'}`,
    `Section: ${student.section || '-'}    |    Academic Year: ${student.academicYear || '-'}    |    Current Sem: ${student.currentSemester || '-'}`,
    `CGPA: ${summary.cgpa.toFixed(2)} (${summary.cgpaSource})    |    Current SGPA: ${summary.currentSgpa.toFixed(2)}    |    Avg Attendance: ${avgAttendance}%`,
  ]

  for (const line of profileLines) {
    doc.text(line, 40, y)
    y += 16
  }

  y += 14
  doc.setFontSize(13)
  doc.setTextColor(15, 23, 42)
  doc.text('Subjects, Attendance & Marks Breakdown', 40, y)
  y += 18

  doc.setFontSize(9)
  doc.setFillColor(241, 245, 249)
  doc.rect(40, y - 11, 515, 18, 'F')
  doc.setTextColor(30, 41, 59)
  doc.text('Sem', 46, y)
  doc.text('Code', 76, y)
  doc.text('Subject Name', 130, y)
  doc.text('Cr', 330, y)
  doc.text('Attended', 360, y)
  doc.text('Att %', 425, y)
  doc.text('Score %', 475, y)
  doc.text('Grade', 525, y)
  y += 18

  doc.setTextColor(51, 65, 85)
  for (const subject of student.subjects || []) {
    if (y > 760) {
      doc.addPage()
      y = 48
    }
    const totals = getSubjectTotals(subject, gradingRules)
    doc.text(String(subject.semester), 46, y)
    doc.text(String(subject.code || '-').slice(0, 8), 76, y)
    doc.text(String(subject.name || '-').slice(0, 34), 130, y)
    doc.text(String(subject.credits), 330, y)
    doc.text(`${totals.attendedClasses}/${totals.totalClasses}`, 360, y)
    doc.text(`${totals.attendancePercentage}%`, 425, y)
    doc.text(`${totals.percentage}%`, 475, y)
    doc.text(`${totals.grade.letter}`, 525, y)
    y += 16
  }

  if (!student.subjects?.length) {
    doc.text('No subjects recorded yet.', 46, y)
  }

  const safeRoll = (student.rollNumber || 'student').replace(/[^a-zA-Z0-9_-]/g, '_')
  doc.save(`${safeRoll}_academic_report.pdf`)
}

export function exportBackupJson({ students, invites, settings, gradingRules }) {
  const payload = {
    app: 'Student Academic Tracker',
    exportedAt: new Date().toISOString(),
    version: 2,
    students: (students || []).filter((s) => !s.isDemo),
    invites: invites || [],
    settings,
    gradingRules,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  triggerDownload(blob, `academic-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`)
}
