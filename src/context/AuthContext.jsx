
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const loadProfile = async (currentUser) => {
      if (!currentUser) {
        if (mounted) {
          setUser(null)
          setProfile(null)
        }
        return
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .maybeSingle()

      if (!mounted) return

      if (error) {
        console.error('Profile loading failed:', error.message)
        setProfile(null)
      } else {
        setProfile(data)
      }

      setUser(currentUser)
    }

    supabase.auth.getSession().then(async ({ data, error }) => {
      if (error) console.error(error.message)
      await loadProfile(data?.session?.user || null)
      if (mounted) setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => {
        if (mounted) {
          loadProfile(session?.user || null)
        }
      }, 0)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const signUp = async ({
    fullName,
    email,
    password,
    rollNumber,
    branch,
    section,
    academicYear,
    currentSemester,
  }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          roll_number: rollNumber,
          branch,
          section,
          academic_year: academicYear,
          current_semester: Number(currentSemester) || 1,
          total_semesters: 8,
        },
      },
    })

    if (error) return { ok: false, error: error.message }

    return {
      ok: true,
      needsEmailConfirmation: !data.session,
    }
  }

  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) return { ok: false, error: error.message }

    return { ok: true }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        signUp,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
