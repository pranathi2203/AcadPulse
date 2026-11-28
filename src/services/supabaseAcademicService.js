
import { supabase } from '../lib/supabaseClient'

export async function loadStudentAcademicData(userId) {
  if (!userId) throw new Error('Student user ID is required.')

  const [
    semesterResult,
    subjectResult,
    assessmentResult,
    notesResult,
  ] = await Promise.all([
    supabase.from('semester_records').select('*').eq('user_id', userId).order('semester_number'),
    supabase.from('subjects').select('*').eq('user_id', userId),
    supabase.from('assessments').select('*').eq('user_id', userId),
    supabase.from('academic_notes').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ])

  const results = [semesterResult, subjectResult, assessmentResult, notesResult]
  const failed = results.find((result) => result.error)

  if (failed) throw new Error(failed.error.message)

  const semesters = semesterResult.data || []
  const subjects = subjectResult.data || []
  const assessments = assessmentResult.data || []
  const notes = notesResult.data || []

  return {
    semesterRecords: semesters.map((semester) => ({
      id: semester.id,
      semester: semester.semester_number,
      term: semester.term,
      credits: Number(semester.credits) || 0,
      manualSgpa: semester.sgpa == null ? null : Number(semester.sgpa),
      status: semester.status,
    })),

    subjects: subjects.map((subject) => {
      const subjectAssessments = assessments.filter(
        (assessment) => assessment.subject_id === subject.id,
      )

      const assessmentData = {}

      subjectAssessments.forEach((assessment) => {
        assessmentData[assessment.assessment_type] = {
          enabled: true,
          obtained: Number(assessment.marks_obtained) || 0,
          max: Number(assessment.max_marks) || 0,
          weightage: Number(assessment.weightage) || 0,
        }
      })

      return {
        id: subject.id,
        semesterId: subject.semester_id,
        semester: semesters.find(
          (semester) => semester.id === subject.semester_id,
        )?.semester_number || 1,
        name: subject.subject_name,
        code: subject.subject_code || '',
        credits: Number(subject.credits) || 0,
        category: subject.category || 'Core',
        instructor: subject.instructor || '',
        attendedClasses: subject.attended_classes || 0,
        totalClasses: subject.total_classes || 0,
        assessments: assessmentData,
      }
    }),

    notes: notes.map((note) => ({
      id: note.id,
      title: note.title,
      content: note.content,
      semester: note.semester_number || 1,
      subjectCode: note.subject_code || '',
      createdAt: note.created_at,
      updatedAt: note.updated_at,
    })),
  }
}

async function getOrCreateSemester(userId, semesterNumber) {
  const { data: existing, error: findError } = await supabase
    .from('semester_records')
    .select('*')
    .eq('user_id', userId)
    .eq('semester_number', semesterNumber)
    .maybeSingle()

  if (findError) throw findError
  if (existing) return existing

  const { data: created, error: createError } = await supabase
    .from('semester_records')
    .insert({
      user_id: userId,
      semester_number: semesterNumber,
      term: `Semester ${semesterNumber}`,
      credits: 0,
      status: 'ongoing',
    })
    .select()
    .single()

  if (createError) throw createError

  return created
}

function makeAssessmentRows(userId, subjectId, assessments) {
  return Object.entries(assessments || {})
    .filter(([, assessment]) => assessment.enabled)
    .map(([type, assessment]) => ({
      user_id: userId,
      subject_id: subjectId,
      assessment_type: type,
      assessment_name: type,
      marks_obtained: Number(assessment.obtained) || 0,
      max_marks: Number(assessment.max) || 0,
      weightage: Number(assessment.weightage) || 0,
    }))
}

export async function createSubjectInSupabase(userId, subjectData) {
  if (!userId) throw new Error('Student user ID is required.')

  const semesterNumber = Number(subjectData.semester) || 1
  const semester = await getOrCreateSemester(userId, semesterNumber)

  const { data: subject, error: subjectError } = await supabase
    .from('subjects')
    .insert({
      user_id: userId,
      semester_id: semester.id,
      subject_name: subjectData.name.trim(),
      subject_code: subjectData.code.trim().toUpperCase(),
      credits: Number(subjectData.credits) || 3,
      category: subjectData.category || 'Core',
      instructor: subjectData.instructor || '',
      attended_classes: Number(subjectData.attendedClasses) || 0,
      total_classes: Number(subjectData.totalClasses) || 0,
    })
    .select()
    .single()

  if (subjectError) throw subjectError

  const assessmentRows = makeAssessmentRows(userId, subject.id, subjectData.assessments)

  if (assessmentRows.length > 0) {
    const { error: assessmentError } = await supabase
      .from('assessments')
      .insert(assessmentRows)

    if (assessmentError) {
      await supabase.from('subjects').delete().eq('id', subject.id).eq('user_id', userId)
      throw assessmentError
    }
  }

  return {
    id: subject.id,
    semesterId: subject.semester_id,
    semester: semesterNumber,
    name: subject.subject_name,
    code: subject.subject_code,
    credits: Number(subject.credits) || 3,
    category: subject.category || 'Core',
    instructor: subject.instructor || '',
    attendedClasses: subject.attended_classes || 0,
    totalClasses: subject.total_classes || 0,
    assessments: subjectData.assessments || {},
  }
}

export async function updateSubjectInSupabase(userId, subjectId, updates) {
  if (!userId || !subjectId) {
    throw new Error('Student and subject IDs are required.')
  }

  const { error: subjectError } = await supabase
    .from('subjects')
    .update({
      subject_name: updates.name.trim(),
      subject_code: updates.code.trim().toUpperCase(),
      credits: Number(updates.credits) || 3,
      category: updates.category || 'Core',
      instructor: updates.instructor || '',
      attended_classes: Number(updates.attendedClasses) || 0,
      total_classes: Number(updates.totalClasses) || 0,
    })
    .eq('id', subjectId)
    .eq('user_id', userId)

  if (subjectError) throw subjectError

  const { data: existingAssessments, error: fetchError } = await supabase
    .from('assessments')
    .select('*')
    .eq('subject_id', subjectId)
    .eq('user_id', userId)

  if (fetchError) throw fetchError

  const existingByType = new Map(
    (existingAssessments || []).map((item) => [item.assessment_type, item]),
  )

  const newRows = makeAssessmentRows(userId, subjectId, updates.assessments)
  const retainedIds = []

  for (const row of newRows) {
    const existing = existingByType.get(row.assessment_type)

    if (existing) {
      const { error } = await supabase
        .from('assessments')
        .update({
          assessment_name: row.assessment_name,
          marks_obtained: row.marks_obtained,
          max_marks: row.max_marks,
          weightage: row.weightage,
        })
        .eq('id', existing.id)
        .eq('user_id', userId)

      if (error) throw error

      retainedIds.push(existing.id)
    } else {
      const { data, error } = await supabase
        .from('assessments')
        .insert(row)
        .select('id')
        .single()

      if (error) throw error

      retainedIds.push(data.id)
    }
  }

  const obsoleteIds = (existingAssessments || [])
    .filter((item) => !retainedIds.includes(item.id))
    .map((item) => item.id)

  if (obsoleteIds.length > 0) {
    const { error } = await supabase
      .from('assessments')
      .delete()
      .in('id', obsoleteIds)
      .eq('user_id', userId)

    if (error) throw error
  }

  return { id: subjectId, ...updates }
}

export async function deleteSubjectInSupabase(userId, subjectId) {
  if (!userId || !subjectId) {
    throw new Error('Student and subject IDs are required.')
  }

  const { error: assessmentError } = await supabase
    .from('assessments')
    .delete()
    .eq('subject_id', subjectId)
    .eq('user_id', userId)

  if (assessmentError) throw assessmentError

  const { error: subjectError } = await supabase
    .from('subjects')
    .delete()
    .eq('id', subjectId)
    .eq('user_id', userId)

  if (subjectError) throw subjectError
}

export async function updateStudentProfileInSupabase(userId, updates) {
  if (!userId) {
    throw new Error('Student user ID is required.')
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: updates.fullName?.trim() || '',
      roll_number: updates.rollNumber?.trim() || '',
      branch: updates.branch?.trim() || '',
      section: updates.section?.trim() || '',
      academic_year: updates.academicYear?.trim() || '',
      current_semester: Number(updates.currentSemester) || 1,
      total_semesters: Number(updates.totalSemesters) || 8,
      phone: updates.phone?.trim() || '',
      bio: updates.bio?.trim() || '',
      advisor: updates.advisor?.trim() || '',
      campus_location: updates.campusLocation?.trim() || '',
      avatar_gradient: updates.avatarGradient || 'from-purple-500 to-blue-500',
    })
    .eq('id', userId)
    .select()
    .single()

  if (error) throw error

  return data
}

export async function updateSemesterRecordInSupabase(userId, semesterNumber, updates) {
  if (!userId || !semesterNumber) {
    throw new Error('Student ID and semester number are required.')
  }

  const semester = Number(semesterNumber)

  const { data, error } = await supabase
    .from('semester_records')
    .upsert(
      {
        user_id: userId,
        semester_number: semester,
        term: updates.term || `Semester ${semester}`,
        credits: Number(updates.credits) || 0,
        sgpa: updates.manualSgpa === '' || updates.manualSgpa == null
          ? null
          : Number(updates.manualSgpa),
        status: updates.status || 'ongoing',
      },
      { onConflict: 'user_id,semester_number' },
    )
    .select()
    .single()

  if (error) throw error

  return {
    id: data.id,
    semester: data.semester_number,
    term: data.term,
    credits: Number(data.credits) || 0,
    manualSgpa: data.sgpa == null ? null : Number(data.sgpa),
    status: data.status,
  }
}

export async function updateGpaSettingsInSupabase(userId, updates) {
  if (!userId) {
    throw new Error('Student user ID is required.')
  }

  const databaseUpdates = {}

  if (Object.hasOwn(updates, 'mode')) {
    if (!['automatic', 'hybrid', 'manual'].includes(updates.mode)) {
      throw new Error('Invalid GPA calculation mode.')
    }
    databaseUpdates.gpa_mode = updates.mode
  }

  if (Object.hasOwn(updates, 'manualCgpa')) {
    const value = updates.manualCgpa
    if (value !== null && (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 10)) {
      throw new Error('Manual CGPA must be between 0 and 10.')
    }
    databaseUpdates.manual_cgpa = value === null ? null : Number(value)
  }

  if (Object.keys(databaseUpdates).length === 0) return null

  const { data, error } = await supabase
    .from('profiles')
    .update(databaseUpdates)
    .eq('id', userId)
    .select('gpa_mode, manual_cgpa')
    .single()

  if (error) throw error

  return {
    mode: data.gpa_mode || 'hybrid',
    manualCgpa: data.manual_cgpa == null ? null : Number(data.manual_cgpa),
  }
}

export async function updateSettingsInSupabase(userId, settings) {
  if (!userId) {
    throw new Error('Student user ID is required.')
  }

  const databaseUpdates = {
    attendance_threshold: Number(settings.attendanceThreshold),
    target_cgpa: Number(settings.targetCgpa),
    compact_cards: Boolean(settings.compactCards),
    email_notifications: Boolean(settings.emailNotifications),
    attendance_alerts: Boolean(settings.attendanceAlerts),
  }

  if (
    !Number.isFinite(databaseUpdates.attendance_threshold) ||
    databaseUpdates.attendance_threshold < 0 ||
    databaseUpdates.attendance_threshold > 100
  ) {
    throw new Error('Attendance threshold must be between 0 and 100.')
  }

  if (
    !Number.isFinite(databaseUpdates.target_cgpa) ||
    databaseUpdates.target_cgpa < 0 ||
    databaseUpdates.target_cgpa > 10
  ) {
    throw new Error('Target CGPA must be between 0 and 10.')
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(databaseUpdates)
    .eq('id', userId)
    .select(
      'attendance_threshold, target_cgpa, compact_cards, email_notifications, attendance_alerts',
    )
    .single()

  if (error) throw error

  return {
    attendanceThreshold: data.attendance_threshold,
    targetCgpa: Number(data.target_cgpa),
    compactCards: data.compact_cards,
    emailNotifications: data.email_notifications,
    attendanceAlerts: data.attendance_alerts,
  }
}
