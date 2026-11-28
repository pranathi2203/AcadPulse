
/**
 * Academic Data Service
 * ---------------------
 * Keeps DEMO DATA separate from REAL student records.
 * Real records are currently stored in localStorage.
 * Supabase connection status is checked using the profiles table.
 */

import { DEMO_STUDENTS } from '../data/demoStudents'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'

const STORAGE_KEY = 'acadpulse_real_workspace_v2'

export function loadDemoStudents() {
  return JSON.parse(JSON.stringify(DEMO_STUDENTS))
}

export function loadRealWorkspace() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)

    if (!raw) return null

    const parsed = JSON.parse(raw)

    return {
      students: Array.isArray(parsed.students)
        ? parsed.students.filter((student) => !student.isDemo)
        : [],
      invites: Array.isArray(parsed.invites) ? parsed.invites : [],
      settings: parsed.settings || null,
      gradingRules: parsed.gradingRules || null,
    }
  } catch (error) {
    console.error('Could not load local student data:', error)
    return null
  }
}

export function saveRealWorkspace(payload) {
  try {
    const sanitized = {
      students: (payload.students || []).filter(
        (student) => !student.isDemo
      ),
      invites: payload.invites || [],
      settings: payload.settings || null,
      gradingRules: payload.gradingRules || null,
      updatedAt: new Date().toISOString(),
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized))
  } catch (error) {
    console.error('Could not save local student data:', error)
  }
}

export async function getSupabaseConnectionStatus() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      connected: false,
      reason: 'Missing Supabase environment variables. Check your .env file.',
    }
  }

  try {
    const { error } = await supabase
      .from('profiles')
      .select('id')
      .limit(1)

    if (error) {
      return {
        connected: false,
        reason: error.message,
      }
    }

    return {
      connected: true,
      reason: 'Successfully connected to Supabase PostgreSQL.',
    }
  } catch (error) {
    return {
      connected: false,
      reason: error.message || 'Unable to connect to Supabase.',
    }
  }
}
