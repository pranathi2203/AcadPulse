
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import {
  loadStudentAcademicData,
  createSubjectInSupabase,
  updateSubjectInSupabase,
  deleteSubjectInSupabase,
  updateStudentProfileInSupabase,
  updateSemesterRecordInSupabase,
  updateGpaSettingsInSupabase,
  updateSettingsInSupabase,
} from '../services/supabaseAcademicService'
import { loadDemoStudents } from '../services/academicDataService'
import { DEFAULT_ASSESSMENTS, DEFAULT_GRADING_RULES } from '../utils/academicCalculations'

const StudentContext = createContext(null)

const DEFAULT_SETTINGS = {
  attendanceThreshold: 75,
  targetCgpa: 8.5,
  compactCards: false,
  emailNotifications: true,
  attendanceAlerts: true,
}

function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

export function StudentProvider({ children }) {
  const { user, profile } = useAuth()

  const [workspaceMode, setWorkspaceMode] = useState('real')
  const [realStudents, setRealStudents] = useState([])
  const [demoStudents, setDemoStudents] = useState(() => loadDemoStudents())
  const [invites, setInvites] = useState([])
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [gradingRules, setGradingRules] = useState(DEFAULT_GRADING_RULES)
  const [activeStudentId, setActiveStudentId] = useState(null)
  const [academicLoading, setAcademicLoading] = useState(false)
  const [academicError, setAcademicError] = useState('')
  const [session, setSession] = useState({
    role: 'student',
    loggedInStudentId: null,
  })

  useEffect(() => {
    let cancelled = false

    async function loadStudent() {
      if (!user) {
        setRealStudents([])
        setActiveStudentId(null)
        setAcademicError('')
        setAcademicLoading(false)
        setSettings({ ...DEFAULT_SETTINGS })
        setSession({ role: 'student', loggedInStudentId: null })
        return
      }

      if (!profile) {
        setRealStudents([])
        setActiveStudentId(null)
        setAcademicLoading(false)
        return
      }

      setAcademicLoading(true)
      setAcademicError('')

      try {
        const academicData = await loadStudentAcademicData(user.id)

        if (cancelled) return

        setSettings({
          attendanceThreshold: Number(profile.attendance_threshold ?? 75),
          targetCgpa: Number(profile.target_cgpa ?? 8.5),
          compactCards: profile.compact_cards ?? false,
          emailNotifications: profile.email_notifications ?? true,
          attendanceAlerts: profile.attendance_alerts ?? true,
        })

        const student = {
          id: user.id,
          isDemo: false,
          isActive: true,
          status: 'active',
          role: 'student',
          fullName: profile.full_name || '',
          name: profile.full_name || '',
          email: profile.email || user.email || '',
          rollNumber: profile.roll_number || '',
          branch: profile.branch || '',
          section: profile.section || '',
          academicYear: profile.academic_year || '',
          currentSemester: Number(profile.current_semester) || 1,
          totalSemesters: Number(profile.total_semesters) || 8,
          avatarUrl: profile.avatar_url || '',
          avatarGradient: profile.avatar_gradient || 'from-purple-500 to-blue-500',
          phone: profile.phone || '',
          bio: profile.bio || '',
          advisor: profile.advisor || '',
          campusLocation: profile.campus_location || '',
          gpaSettings: {
            mode: profile.gpa_mode || 'hybrid',
            manualCgpa: profile.manual_cgpa == null
              ? null
              : Number(profile.manual_cgpa),
          },
          semesterRecords: academicData.semesterRecords || [],
          subjects: academicData.subjects || [],
          notes: academicData.notes || [],
          createdAt: profile.created_at || new Date().toISOString(),
        }

        setRealStudents([student])
        setActiveStudentId(user.id)
        setSession({
          role: 'student',
          loggedInStudentId: user.id,
        })
      } catch (error) {
        if (!cancelled) {
          setRealStudents([])
          setActiveStudentId(user.id)
          setAcademicError(error.message || 'Could not load academic records.')
          console.error('Academic data loading failed:', error)
        }
      } finally {
        if (!cancelled) setAcademicLoading(false)
      }
    }

    loadStudent()

    return () => {
      cancelled = true
    }
  }, [user, profile])

  const students = workspaceMode === 'demo' ? demoStudents : realStudents

  const activeStudent = useMemo(() => {
    if (!students.length) return null

    if (workspaceMode === 'real') {
      return students.find((student) => student.id === user?.id) || null
    }

    return students.find((student) => student.id === activeStudentId) || students[0]
  }, [students, activeStudentId, workspaceMode, user])

  const setActiveStudentsList = (updater) => {
    if (workspaceMode === 'demo') {
      setDemoStudents(updater)
    } else {
      setRealStudents(updater)
    }
  }

  const enterDemoMode = () => {
    const freshDemo = loadDemoStudents()
    setDemoStudents(freshDemo)
    setWorkspaceMode('demo')
    setActiveStudentId(freshDemo[0]?.id || null)
  }

  const exitDemoMode = () => {
    setWorkspaceMode('real')
    setActiveStudentId(user?.id || null)
  }

  const loginAsAdmin = () => ({
    ok: false,
    error: 'Administrator login is not configured. Please use your student account.',
  })

  const loginAsStudent = () => ({
    ok: false,
    error: 'Please sign in through the AcadPulse login page.',
  })

  const addStudent = () => ({
    ok: false,
    error: 'Student accounts must be created through Supabase registration.',
  })

  const inviteStudent = ({ email, fullName, rollNumber, branch }) => {
    const invite = {
      id: generateId('inv'),
      email: email.trim(),
      fullName: fullName.trim(),
      rollNumber: rollNumber.trim(),
      branch: branch?.trim() || '',
      status: 'pending',
      createdAt: new Date().toISOString(),
    }

    setInvites((prev) => [invite, ...prev])
    return invite
  }

  const revokeInvite = (inviteId) => {
    setInvites((prev) => prev.filter((invite) => invite.id !== inviteId))
  }

  const updateStudentProfile = async (studentId, updates) => {
    if (workspaceMode === 'real') {
      if (!user || studentId !== user.id) {
        throw new Error('You can only update your own profile.')
      }

      const savedProfile = await updateStudentProfileInSupabase(user.id, updates)

      setRealStudents((prev) =>
        prev.map((student) =>
          student.id === studentId
            ? {
                ...student,
                fullName: savedProfile.full_name || '',
                name: savedProfile.full_name || '',
                rollNumber: savedProfile.roll_number || '',
                email: user.email || student.email,
                branch: savedProfile.branch || '',
                department: savedProfile.branch || '',
                section: savedProfile.section || '',
                academicYear: savedProfile.academic_year || '',
                batch: savedProfile.academic_year || '',
                currentSemester: Number(savedProfile.current_semester) || 1,
                totalSemesters: Number(savedProfile.total_semesters) || 8,
                phone: savedProfile.phone || '',
                bio: savedProfile.bio || '',
                advisor: savedProfile.advisor || '',
                campusLocation: savedProfile.campus_location || '',
                avatarGradient: savedProfile.avatar_gradient || 'from-purple-500 to-blue-500',
              }
            : student,
        ),
      )

      return savedProfile
    }

    setDemoStudents((prev) =>
      prev.map((student) =>
        student.id === studentId ? { ...student, ...updates } : student,
      ),
    )

    return true
  }

  const toggleStudentActive = () => ({
    ok: false,
    error: 'Account activation must be managed through a trusted administrator function.',
  })

  const deleteStudent = () => ({
    ok: false,
    error: 'Student accounts cannot be deleted from the academic dashboard.',
  })

  const addSubject = async (studentId, subjectData) => {
    if (workspaceMode === 'real') {
      if (!user || studentId !== user.id) {
        throw new Error('You can only add subjects to your own account.')
      }

      const newSubject = await createSubjectInSupabase(user.id, subjectData)

      setRealStudents((prev) =>
        prev.map((student) =>
          student.id === studentId
            ? {
                ...student,
                subjects: [...(student.subjects || []), newSubject],
              }
            : student,
        ),
      )

      return newSubject
    }

    const newSubject = {
      id: generateId('sub'),
      semester: Number(subjectData.semester) || 1,
      semesterId: subjectData.semesterId || null,
      code: subjectData.code?.trim().toUpperCase() || 'SUB101',
      name: subjectData.name?.trim() || 'Untitled Subject',
      credits: Number(subjectData.credits) || 3,
      category: subjectData.category || 'Core',
      instructor: subjectData.instructor?.trim() || '',
      attendedClasses: Number(subjectData.attendedClasses) || 0,
      totalClasses: Number(subjectData.totalClasses) || 0,
      assessments: subjectData.assessments
        ? JSON.parse(JSON.stringify(subjectData.assessments))
        : JSON.parse(JSON.stringify(DEFAULT_ASSESSMENTS)),
    }

    setDemoStudents((prev) =>
      prev.map((student) =>
        student.id === studentId
          ? { ...student, subjects: [...(student.subjects || []), newSubject] }
          : student,
      ),
    )

    return newSubject
  }

  const updateSubject = async (studentId, subjectId, updates) => {
    if (workspaceMode === 'real') {
      if (!user || studentId !== user.id) {
        throw new Error('You can only update subjects in your own account.')
      }

      const updatedSubject = await updateSubjectInSupabase(
        user.id,
        subjectId,
        updates,
      )

      setRealStudents((prev) =>
        prev.map((student) =>
          student.id === studentId
            ? {
                ...student,
                subjects: (student.subjects || []).map((subject) =>
                  subject.id === subjectId
                    ? { ...subject, ...updatedSubject }
                    : subject,
                ),
              }
            : student,
        ),
      )

      return updatedSubject
    }

    setDemoStudents((prev) =>
      prev.map((student) =>
        student.id === studentId
          ? {
              ...student,
              subjects: (student.subjects || []).map((subject) =>
                subject.id === subjectId
                  ? { ...subject, ...updates }
                  : subject,
              ),
            }
          : student,
      ),
    )
  }

  const deleteSubject = async (studentId, subjectId) => {
    if (workspaceMode === 'real') {
      if (!user || studentId !== user.id) {
        throw new Error('You can only delete subjects from your own account.')
      }

      await deleteSubjectInSupabase(user.id, subjectId)

      setRealStudents((prev) =>
        prev.map((student) =>
          student.id === studentId
            ? {
                ...student,
                subjects: (student.subjects || []).filter(
                  (subject) => subject.id !== subjectId,
                ),
              }
            : student,
        ),
      )

      return
    }

    setDemoStudents((prev) =>
      prev.map((student) =>
        student.id === studentId
          ? {
              ...student,
              subjects: (student.subjects || []).filter(
                (subject) => subject.id !== subjectId,
              ),
            }
          : student,
      ),
    )
  }

  const updateSemesterRecord = async (studentId, semesterNumber, updates) => {
    if (workspaceMode === 'real') {
      if (!user || studentId !== user.id) {
        throw new Error('You can only update your own semester records.')
      }

      const savedRecord = await updateSemesterRecordInSupabase(
        user.id,
        semesterNumber,
        updates,
      )

      setRealStudents((prev) =>
        prev.map((student) => {
          if (student.id !== studentId) return student

          const records = student.semesterRecords || []
          const exists = records.some(
            (record) => Number(record.semester) === Number(semesterNumber),
          )

          const nextRecords = exists
            ? records.map((record) =>
                Number(record.semester) === Number(semesterNumber)
                  ? { ...record, ...savedRecord }
                  : record,
              )
            : [...records, savedRecord]

          return { ...student, semesterRecords: nextRecords }
        }),
      )

      return savedRecord
    }

    const semester = Number(semesterNumber)

    setDemoStudents((prev) =>
      prev.map((student) => {
        if (student.id !== studentId) return student

        const records = student.semesterRecords || []
        const exists = records.some(
          (record) => Number(record.semester) === semester,
        )

        const nextRecords = exists
          ? records.map((record) =>
              Number(record.semester) === semester
                ? { ...record, ...updates }
                : record,
            )
          : [
              ...records,
              {
                semester,
                term: `Semester ${semester}`,
                credits: 0,
                manualSgpa: null,
                ...updates,
              },
            ]

        return { ...student, semesterRecords: nextRecords }
      }),
    )
  }

  const updateGpaSettings = async (studentId, gpaUpdates) => {
    if (workspaceMode === 'real') {
      if (!user || studentId !== user.id) {
        throw new Error('You can only update your own GPA settings.')
      }

      const savedSettings = await updateGpaSettingsInSupabase(
        user.id,
        gpaUpdates,
      )

      setRealStudents((prev) =>
        prev.map((student) =>
          student.id === studentId
            ? {
                ...student,
                gpaSettings: {
                  ...(student.gpaSettings || {}),
                  ...savedSettings,
                },
              }
            : student,
        ),
      )

      return savedSettings
    }

    setDemoStudents((prev) =>
      prev.map((student) =>
        student.id === studentId
          ? {
              ...student,
              gpaSettings: {
                ...(student.gpaSettings || {}),
                ...gpaUpdates,
              },
            }
          : student,
      ),
    )
  }

  const addNote = (studentId, noteData) => {
    if (workspaceMode === 'real' && studentId !== user?.id) return null

    const now = new Date().toISOString()

    const note = {
      id: generateId('note'),
      title: noteData.title?.trim() || 'Academic Note',
      content: noteData.content?.trim() || '',
      semester: Number(noteData.semester) || 1,
      subjectCode: noteData.subjectCode?.trim() || '',
      createdAt: now,
      updatedAt: now,
    }

    setActiveStudentsList((prev) =>
      prev.map((student) =>
        student.id === studentId
          ? { ...student, notes: [note, ...(student.notes || [])] }
          : student,
      ),
    )

    return note
  }

  const updateNote = (studentId, noteId, updates) => {
    if (workspaceMode === 'real' && studentId !== user?.id) return

    setActiveStudentsList((prev) =>
      prev.map((student) => {
        if (student.id !== studentId) return student

        return {
          ...student,
          notes: (student.notes || []).map((note) =>
            note.id === noteId
              ? { ...note, ...updates, updatedAt: new Date().toISOString() }
              : note,
          ),
        }
      }),
    )
  }

  const deleteNote = (studentId, noteId) => {
    if (workspaceMode === 'real' && studentId !== user?.id) return

    setActiveStudentsList((prev) =>
      prev.map((student) => {
        if (student.id !== studentId) return student

        return {
          ...student,
          notes: (student.notes || []).filter((note) => note.id !== noteId),
        }
      }),
    )
  }

  const updateSettings = (partial) => {
    setSettings((prev) => ({ ...prev, ...partial }))
  }

  const saveSettings = async (settingsToSave = settings) => {
    if (workspaceMode === 'demo') {
      return { ok: true }
    }

    if (!user) {
      throw new Error('Please sign in to save your settings.')
    }

    const savedSettings = await updateSettingsInSupabase(
      user.id,
      settingsToSave,
    )

    setSettings(savedSettings)

    return { ok: true }
  }

  const resetSettings = async () => {
    setSettings({ ...DEFAULT_SETTINGS })

    if (workspaceMode === 'demo') {
      return { ok: true }
    }

    if (!user) {
      throw new Error('Please sign in to reset your settings.')
    }

    await updateSettingsInSupabase(user.id, DEFAULT_SETTINGS)

    return { ok: true }
  }

  const updateGradingRules = (partial) =>
    setGradingRules((prev) => ({ ...prev, ...partial }))

  const importBackupData = (payload) => {
    if (!payload || !Array.isArray(payload.students)) {
      return { ok: false, error: 'Invalid backup file format.' }
    }

    if (workspaceMode === 'real') {
      return {
        ok: false,
        error: 'Importing real student records is disabled until secure Supabase restore is implemented.',
      }
    }

    const cleanStudents = payload.students.filter((student) => student.isDemo)
    setDemoStudents(cleanStudents)

    if (payload.settings) {
      setSettings({ ...DEFAULT_SETTINGS, ...payload.settings })
    }

    if (payload.gradingRules) {
      setGradingRules({ ...DEFAULT_GRADING_RULES, ...payload.gradingRules })
    }

    return { ok: true, count: cleanStudents.length }
  }

  const clearRealWorkspace = () => ({
    ok: false,
    error: 'Real student records cannot be cleared from this dashboard.',
  })

  const value = {
    workspaceMode,
    isDemoMode: workspaceMode === 'demo',
    academicLoading,
    academicError,
    enterDemoMode,
    exitDemoMode,
    students,
    realStudents,
    invites,
    activeStudent,
    activeStudentId,
    setActiveStudentId,
    session,
    loginAsAdmin,
    loginAsStudent,
    addStudent,
    inviteStudent,
    revokeInvite,
    updateStudentProfile,
    toggleStudentActive,
    deleteStudent,
    addSubject,
    updateSubject,
    deleteSubject,
    updateSemesterRecord,
    updateGpaSettings,
    addNote,
    updateNote,
    deleteNote,
    settings,
    updateSettings,
    saveSettings,
    resetSettings,
    gradingRules,
    updateGradingRules,
    importBackupData,
    clearRealWorkspace,
  }

  return (
    <StudentContext.Provider value={value}>
      {children}
    </StudentContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStudent() {
  const context = useContext(StudentContext)

  if (!context) {
    throw new Error('useStudent must be used inside a StudentProvider')
  }

  return context
}
