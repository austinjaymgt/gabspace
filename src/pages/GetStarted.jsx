import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { theme as t } from '../theme'
import gabspaceLockup from '../assets/gabspace-lockup-dark-bg.svg'
import PasswordRequirements from '../components/PasswordRequirements'
import SupportFooter from '../components/SupportFooter'
import { publicOrigin } from '../lib/native'

// A plain light radial — NOT var(--gradient-bg), which under
// .force-light-theme resolves to the dark plum brand gradient (intentional
// for the existing sign-in card's dark-backdrop look, kept as-is there).
// Account creation should read as one consistent light
// surface instead.
const LIGHT_BG = 'radial-gradient(circle at 50% 0%, #f7f0f6 0%, #F5F5F7 70%)'

const inputStyle = { padding: '10px 14px', borderRadius: t.radius.full, border: `1px solid ${t.colors.border}`, fontSize: t.fontSizes.md, outline: 'none', color: t.colors.textPrimary, fontFamily: t.fonts.sans, width: '100%', boxSizing: 'border-box' }
const labelStyle = { fontSize: t.fontSizes.sm, fontWeight: '500', color: t.colors.textSecondary }

export default function GetStarted({ onBackToLogin }) {
  const [signupsOpen, setSignupsOpen] = useState(true)
  const [checkingSignups, setCheckingSignups] = useState(true)
  const [step, setStep] = useState('account') // 'account' | 'sent'
  const [fullName, setFullName] = useState('')
  const [workspaceName, setWorkspaceName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [waitlistSubmitting, setWaitlistSubmitting] = useState(false)
  const [waitlistDone, setWaitlistDone] = useState(false)

  useEffect(() => {
    supabase
      .from('platform_settings')
      .select('signups_open')
      .single()
      .then(({ data }) => {
        if (data) setSignupsOpen(data.signups_open)
        setCheckingSignups(false)
      })
  }, [])

  async function handleWaitlistSubmit(e) {
    e.preventDefault()
    setWaitlistSubmitting(true)
    setError(null)
    const { error: waitlistError } = await supabase.from('waitlist').insert({ email })
    if (waitlistError) {
      setError(waitlistError.message.includes('duplicate') ? "You're already on the waitlist." : waitlistError.message)
    } else {
      setWaitlistDone(true)
    }
    setWaitlistSubmitting(false)
  }

  async function handleAccountSubmit(e) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, workspace_name: workspaceName },
        emailRedirectTo: `${publicOrigin()}/welcome`,
      },
    })

    if (signUpError) {
      setError(signUpError.message)
      setSubmitting(false)
      return
    }

    // Email confirmation is off for this project, so signUp() already
    // returns a session and App.jsx's session listener swaps this page out
    // for the workspace. If confirmation is ever turned back on, there's no
    // session yet and this falls through to the "check your email" step.
    if (data.session) return

    setSubmitting(false)
    setStep('sent')
  }


  return (
    <div className="force-light-theme" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '28px', backgroundImage: LIGHT_BG, fontFamily: t.fonts.sans, padding: '40px 16px', boxSizing: 'border-box' }}>
      <img src={gabspaceLockup} alt="gabspace" style={{ height: '44px', width: 'auto' }} />

      <div style={{ backgroundColor: t.colors.bgCard, borderRadius: t.radius.card, padding: '48px', width: '100%', maxWidth: '440px', boxShadow: t.shadows.lg }}>
        {checkingSignups ? (
          <p style={{ fontSize: t.fontSizes.md, color: t.colors.textTertiary, textAlign: 'center', margin: 0 }}>Loading…</p>
        ) : !signupsOpen ? (
          <>
            {waitlistDone ? (
              <div style={{ textAlign: 'center', padding: '12px 0' }}>
                <div style={{ fontSize: 28, marginBottom: 10 }}>✨</div>
                <h2 style={{ fontSize: t.fontSizes.xl, fontWeight: '700', color: t.colors.textPrimary, margin: '0 0 8px', fontFamily: t.fonts.heading }}>You're on the list.</h2>
                <p style={{ fontSize: t.fontSizes.base, color: t.colors.textTertiary, margin: 0 }}>We'll email you the moment signups open back up.</p>
              </div>
            ) : (
              <>
                <p style={{ fontSize: t.fontSizes.md, color: t.colors.textTertiary, margin: '0 0 24px', fontStyle: 'italic' }}>signups are paused — join the waitlist.</p>
                <form onSubmit={handleWaitlistSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {error && (
                    <div style={{ padding: '10px 14px', borderRadius: t.radius.md, backgroundColor: t.colors.dangerLight, color: t.colors.danger, fontSize: t.fontSizes.base }}>{error}</div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={labelStyle}>Email</label>
                    <input style={inputStyle} type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
                  </div>
                  <button type="submit" disabled={waitlistSubmitting} style={{ padding: '12px', borderRadius: t.radius.full, border: 'none', backgroundColor: t.colors.primary, color: '#FFFFFF', fontSize: t.fontSizes.md, fontWeight: '600', cursor: 'pointer', fontFamily: t.fonts.sans }}>
                    {waitlistSubmitting ? 'Joining…' : 'Join waitlist'}
                  </button>
                </form>
              </>
            )}
          </>
        ) : step === 'sent' ? (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <div style={{ fontSize: 28, marginBottom: 10 }}>✨</div>
            <h2 style={{ fontSize: t.fontSizes.xl, fontWeight: '700', color: t.colors.textPrimary, margin: '0 0 10px', fontFamily: t.fonts.heading }}>Check your email</h2>
            <p style={{ fontSize: t.fontSizes.base, color: t.colors.textTertiary, margin: 0, lineHeight: 1.6 }}>
              We sent a confirmation link to <strong style={{ color: t.colors.textPrimary }}>{email}</strong>. Click it and we'll take you straight into your new space.
            </p>
          </div>
        ) : (
          <>
            <p style={{ fontSize: t.fontSizes.md, color: t.colors.textTertiary, margin: '0 0 8px', fontStyle: 'italic' }}>create your space.</p>
            <p style={{ fontSize: t.fontSizes.xs, color: t.colors.textTertiary, margin: '0 0 24px' }}>Free for creative folks — no card needed.</p>
            <form onSubmit={handleAccountSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {error && (
                <div style={{ padding: '10px 14px', borderRadius: t.radius.md, backgroundColor: t.colors.dangerLight, color: t.colors.danger, fontSize: t.fontSizes.base }}>{error}</div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={labelStyle}>Your name</label>
                <input style={inputStyle} type="text" placeholder="Jane Doe" value={fullName} onChange={e => setFullName(e.target.value)} required />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={labelStyle}>Workspace name</label>
                <input style={inputStyle} type="text" placeholder="Jane Doe Studio" value={workspaceName} onChange={e => setWorkspaceName(e.target.value)} required />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={labelStyle}>Email</label>
                <input style={inputStyle} type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={labelStyle}>Password</label>
                <div style={{ position: 'relative' }}>
                  <input style={{ ...inputStyle, paddingRight: '44px' }} type={showPassword ? 'text' : 'password'} placeholder="At least 8 characters" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} />
                  <button type="button" onClick={() => setShowPassword(p => !p)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: t.colors.textTertiary, padding: '2px', lineHeight: 1 }}>
                    {showPassword ? '🙈' : '👁'}
                  </button>
                </div>
                {password && <PasswordRequirements password={password} />}
              </div>
              <button type="submit" disabled={submitting} style={{ padding: '12px', borderRadius: t.radius.full, border: 'none', backgroundColor: t.colors.primary, color: '#FFFFFF', fontSize: t.fontSizes.md, fontWeight: '600', cursor: submitting ? 'default' : 'pointer', opacity: submitting ? 0.7 : 1, fontFamily: t.fonts.sans }}>
                {submitting ? 'Creating your space…' : 'Create my space →'}
              </button>
              <div style={{ textAlign: 'center', marginTop: '4px', paddingTop: '16px', borderTop: `1px solid ${t.colors.border}`, fontSize: t.fontSizes.sm, color: t.colors.textTertiary }}>
                Already have an account?{' '}
                <button type="button" onClick={onBackToLogin} style={{ background: 'none', border: 'none', color: t.colors.primary, fontSize: t.fontSizes.sm, fontWeight: '600', cursor: 'pointer', fontFamily: t.fonts.sans, padding: 0 }}>
                  Sign in
                </button>
              </div>
            </form>
          </>
        )}
      </div>
      <SupportFooter />
    </div>
  )
}
