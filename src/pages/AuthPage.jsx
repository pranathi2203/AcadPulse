
import { useState } from 'react'
import { GraduationCap, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function AuthPage() {
  const { signIn, signUp } = useAuth()

  const [mode, setMode] = useState('login')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    rollNumber: '',
    branch: '',
    section: '',
    academicYear: '',
    currentSemester: '1',
  })

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      if (mode === 'register') {
        const result = await signUp(form)

        if (!result.ok) {
          setError(result.error)
        } else if (result.needsEmailConfirmation) {
          setMessage('Account created! Please check your email to confirm your account before logging in.')
          setMode('login')
        } else {
          setMessage('Account created successfully!')
        }
      } else {
        const result = await signIn(form.email, form.password)

        if (!result.ok) {
          setError(result.error)
        }
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20'

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070b14] px-4 py-10 text-white">
      <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-[#0f172a] p-7 shadow-2xl sm:p-9">

        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600">
            <GraduationCap className="h-8 w-8" />
          </div>

          <h1 className="text-3xl font-bold">AcadPulse</h1>
          <p className="mt-2 text-sm text-slate-400">
            Your Personal Academic Tracker
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setError('')
              setMessage('')
            }}
            className={`rounded-lg py-2.5 text-sm font-semibold ${
              mode === 'login'
                ? 'bg-purple-600 text-white'
                : 'text-slate-400'
            }`}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('register')
              setError('')
              setMessage('')
            }}
            className={`rounded-lg py-2.5 text-sm font-semibold ${
              mode === 'register'
                ? 'bg-purple-600 text-white'
                : 'text-slate-400'
            }`}
          >
            Create Account
          </button>
        </div>

        <h2 className="mb-1 text-xl font-bold">
          {mode === 'login' ? 'Welcome Back!' : 'Create Your Account'}
        </h2>

        <p className="mb-6 text-sm text-slate-400">
          {mode === 'login'
            ? 'Login to access your academic dashboard.'
            : 'Register to start tracking your academic progress.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">

          {mode === 'register' && (
            <>
              <input
                name="fullName"
                placeholder="Full Name"
                value={form.fullName}
                onChange={handleChange}
                className={inputClass}
                required
              />

              <input
                name="rollNumber"
                placeholder="Roll Number"
                value={form.rollNumber}
                onChange={handleChange}
                className={inputClass}
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <input
                  name="branch"
                  placeholder="Branch"
                  value={form.branch}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />

                <input
                  name="section"
                  placeholder="Section"
                  value={form.section}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              <input
                name="academicYear"
                placeholder="Academic Year (e.g. 2025-2029)"
                value={form.academicYear}
                onChange={handleChange}
                className={inputClass}
                required
              />

              <select
                name="currentSemester"
                value={form.currentSemester}
                onChange={handleChange}
                className={inputClass}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </>
          )}

          <input
            type="email"
            name="email"
            placeholder="College Email Address"
            value={form.email}
            onChange={handleChange}
            className={inputClass}
            required
          />

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="Password (minimum 8 characters)"
              value={form.password}
              onChange={handleChange}
              className={`${inputClass} pr-12`}
              minLength={8}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute top-1/2 right-4 -translate-y-1/2 text-slate-400"
              aria-label="Toggle password visibility"
            >
              {showPassword
                ? <EyeOff size={18} />
                : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          {message && (
            <p className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 py-3.5 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Login to AcadPulse'
                : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Your academic information is personal and should remain private.
        </p>
      </div>
    </div>
  )
}
