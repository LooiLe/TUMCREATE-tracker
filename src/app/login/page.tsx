'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { 
  ALLOWED_INSTITUTIONAL_DOMAINS, 
  isAllowedInstitutionalEmail, 
  extractEmailDomain,
  generateVerificationCode
} from '@/lib/auth-config';
import { User, UserRole } from '@/types';
import { 
  ArrowRight, 
  Lock, 
  AlertCircle, 
  CheckCircle2, 
  KeyRound, 
  ChevronDown, 
  ChevronUp,
  Mail,
  RefreshCw,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  BadgeCheck,
  Loader2
} from 'lucide-react';

type AuthMode = 'login' | 'signup';
type SignUpStep = 'details' | 'otp';

export default function LoginPage() {
  const router = useRouter();
  const { users, currentUser, setCurrentUser, addUser, logAudit } = useStore();

  // Mode Selection
  const [authMode, setAuthMode] = useState<AuthMode>('login');

  // --- LOG IN STATES ---
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // --- SIGN UP STATES ---
  const [signUpStep, setSignUpStep] = useState<SignUpStep>('details');
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpRole, setSignUpRole] = useState<UserRole>('pi');
  const [signUpTitle, setSignUpTitle] = useState('Principal Investigator');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  
  // OTP Verification States
  const [verificationCode, setVerificationCode] = useState('');
  const [activeCode, setActiveCode] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [isSimulated, setIsSimulated] = useState(false);

  // Cooldown countdown timer
  React.useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);


  // General Notification States
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showRosterQuickSelect, setShowRosterQuickSelect] = useState(true);

  // Clear messages when switching tabs
  const switchAuthMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setErrorMessage(null);
    setSuccessMessage(null);
    setSignUpStep('details');
  };

  // ==========================================
  // 1. STANDARD LOG IN HANDLER (Email + Password)
  // ==========================================
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMessage('Please enter your institutional email address.');
      return;
    }

    if (!loginPassword.trim()) {
      setErrorMessage('Please enter your password.');
      return;
    }

    // Check against authorized domains
    if (!isAllowedInstitutionalEmail(cleanEmail)) {
      const domain = extractEmailDomain(cleanEmail) || 'unrecognized';
      setErrorMessage(
        `Access Restricted: "@${domain}" is not an authorized domain. Currently, only @${ALLOWED_INSTITUTIONAL_DOMAINS.join(', @')} can sign in.`
      );
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: loginPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(data.error || 'Authentication failed. Please check your password.');
        setIsLoggingIn(false);
        return;
      }

      const authenticatedUser: User = data.user;

      // Authenticate user in client store
      setCurrentUser(authenticatedUser);

      logAudit({
        action: 'login_password',
        targetType: 'user',
        targetId: authenticatedUser.id,
        details: `Authenticated via verified email and password (${authenticatedUser.email})`
      });

      setSuccessMessage(`Welcome back, ${authenticatedUser.name}!`);
      setTimeout(() => {
        router.push('/');
      }, 600);
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error while attempting to sign in.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // ==========================================
  // 2. SIGN UP STEP 1: Details & Send OTP
  // ==========================================
  const handleSignUpDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = signUpEmail.trim().toLowerCase();
    if (!signUpName.trim() || !cleanEmail) {
      setErrorMessage('Please fill in all required profile fields.');
      return;
    }

    if (!isAllowedInstitutionalEmail(cleanEmail)) {
      const domain = extractEmailDomain(cleanEmail) || 'unrecognized';
      setErrorMessage(
        `Access Restricted: "@${domain}" is not an authorized domain. Registration requires an official email (@${ALLOWED_INSTITUTIONAL_DOMAINS.join(', @')}).`
      );
      return;
    }

    // Check if user already exists
    const existing = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      setErrorMessage(`An account with ${cleanEmail} already exists. Please switch to the Sign In tab.`);
      return;
    }

    if (signUpPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    if (signUpPassword !== signUpConfirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter your password.');
      return;
    }

    setIsSendingOtp(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(data.error || 'Failed to dispatch verification code.');
        setIsSendingOtp(false);
        return;
      }

      setIsSimulated(!!data.simulated);
      if (data.devCode) {
        setActiveCode(data.devCode);
      } else {
        setActiveCode('');
      }

      setVerificationCode('');
      setSignUpStep('otp');
      setCooldown(60);
      setSuccessMessage(data.message || `A 6-digit verification code has been dispatched to ${cleanEmail}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error sending verification code.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Resend OTP code
  const handleResendOTP = async () => {
    if (cooldown > 0 || isResending) return;
    setIsResending(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: signUpEmail.trim().toLowerCase() }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(data.error || 'Failed to resend code.');
        setIsResending(false);
        return;
      }

      setIsSimulated(!!data.simulated);
      if (data.devCode) {
        setActiveCode(data.devCode);
      } else {
        setActiveCode('');
      }

      setVerificationCode('');
      setCooldown(60);
      setSuccessMessage(data.message || `New verification code sent to ${signUpEmail}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error requesting new code.');
    } finally {
      setIsResending(false);
    }
  };

  // ==========================================
  // 3. SIGN UP STEP 2: Verify OTP & Create Account
  // ==========================================
  const handleVerifyOTPSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanCode = verificationCode.trim();
    if (cleanCode.length !== 6) {
      setErrorMessage('Please enter the complete 6-digit verification code.');
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: signUpEmail.trim().toLowerCase(),
          code: cleanCode,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(data.error || 'Invalid verification code. Please check and try again.');
        setIsVerifyingOtp(false);
        return;
      }

      // Determine title and role
      const roleDefaultTitles: Record<string, string> = {
        pi: 'Principal Investigator (PI)',
        research_fellow: 'Research Fellow',
        research_engineer: 'Research Engineer',
        research_assistant: 'Research Assistant',
      };
      const userTitle = roleDefaultTitles[signUpRole] || (signUpTitle.trim() || 'Researcher');

      const newUser: User = {
        id: `user-${Date.now().toString().slice(-4)}`,
        name: signUpName.trim(),
        email: signUpEmail.trim().toLowerCase(),
        password: signUpPassword,
        role: signUpRole,
        availabilityStatus: 'active',
        title: userTitle,
        location: 'CREATE Tower, Level 10',
        bio: 'TUMCREATE Researcher collaborating on interdisciplinary grant initiatives.',
        skills: ['Research & Engineering', 'TUMCREATE Initiatives'],
        avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`
      };

      // Persist directly to Supabase
      try {
        await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser),
        });
      } catch (saveErr) {
        console.error('Failed to immediately save user to Supabase:', saveErr);
      }

      addUser(newUser);
      setCurrentUser(newUser);

      // Signal Header to pop up "Edit Details" on the home page for smooth onboarding
      if (typeof window !== 'undefined') {
        localStorage.setItem('tumcreate_open_profile_onboarding', 'true');
      }

      logAudit({
        action: 'register_signup_otp',
        targetType: 'user',
        targetId: newUser.id,
        details: `Registered account via 6-digit OTP verification (${newUser.email})`
      });

      setSuccessMessage(`Account verified! Welcome to TUMCREATE Progress, ${newUser.name}!`);
      setTimeout(() => {
        router.push('/');
      }, 700);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error communicating with verification service.');
    } finally {
      setIsVerifyingOtp(false);
    }
  };


  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center px-4 py-10">
      
      <div className="w-full max-w-lg space-y-6">
        
        {/* Brand & Logo Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 shadow-xs">
            <Image 
              src="/logo.png" 
              alt="TUMCREATE Logo" 
              width={140} 
              height={32} 
              style={{ width: 'auto', height: '32px' }}
              className="h-8 w-auto object-contain"
              priority
            />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
              TUMCREATE Progress
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Internal Research Visibility & Deliverables Platform
            </p>
          </div>
        </div>

        {/* Main Authentication Container Card */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 shadow-xl space-y-6">
          
          {/* Top Auth Mode Tabs */}
          <div className="grid grid-cols-2 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/80">
            <button
              type="button"
              onClick={() => switchAuthMode('login')}
              className={`py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                authMode === 'login'
                  ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>Log In</span>
            </button>
            <button
              type="button"
              onClick={() => switchAuthMode('signup')}
              className={`py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                authMode === 'signup'
                  ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Sign Up</span>
            </button>
          </div>

          {/* Status Alerts */}
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 rounded-2xl border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 rounded-2xl border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <div>{successMessage}</div>
            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 1: USUAL LOG IN (Email & Password - No OTP)       */}
          {/* ==================================================== */}
          {authMode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4 animate-in fade-in">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-600" />
                  <span>Institutional Sign In</span>
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Enter your email address and password to access your workspace.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Institutional Email
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="e.g. markus.weber@tum-create.edu.sg"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Password
                  </label>
                  <span className="text-[11px] text-zinc-400">Default for seed roster: <code className="font-mono text-zinc-600 dark:text-zinc-300">password123</code></span>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-zinc-600 dark:text-zinc-400">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Remember this device</span>
                </label>
                <span className="text-zinc-400 text-[11px]">
                  Protected by Supabase Auth
                </span>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Sign In to Workspace</span>
                  </>
                )}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => switchAuthMode('signup')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold cursor-pointer"
                >
                  Don't have an account? Sign up with OTP →
                </button>
              </div>
            </form>
          )}

          {/* ==================================================== */}
          {/* TAB 2: SIGN UP (Requires 6-Digit Email OTP)          */}
          {/* ==================================================== */}
          {authMode === 'signup' && (
            <div className="space-y-4 animate-in fade-in">
              
              {/* STEP 1: Registration Details & Password */}
              {signUpStep === 'details' && (
                <form onSubmit={handleSignUpDetailsSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-blue-600" />
                      <span>Researcher Registration</span>
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Step 1 of 2: Enter institutional credentials. A 6-digit OTP will verify your email.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Felix Meier"
                      value={signUpName}
                      onChange={(e) => setSignUpName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      Institutional Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. felix.meier@tum-create.edu.sg"
                      value={signUpEmail}
                      onChange={(e) => setSignUpEmail(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                    />
                    <div className="text-[10px] text-zinc-400 mt-1">
                      Permitted: <code className="font-mono text-zinc-600 dark:text-zinc-300">@{ALLOWED_INSTITUTIONAL_DOMAINS.slice(0, 3).join(', @')}...</code>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      System Role
                    </label>
                    <select
                      value={signUpRole}
                      onChange={(e) => setSignUpRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                    >
                      <option value="pi">Principal Investigator (PI)</option>
                      <option value="research_fellow">Research Fellow</option>
                      <option value="research_engineer">Research Engineer</option>
                      <option value="research_assistant">Research Assistant</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                        Password (min. 6 chars) *
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="Create password"
                        value={signUpPassword}
                        onChange={(e) => setSignUpPassword(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                        Confirm Password *
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="Repeat password"
                        value={signUpConfirmPassword}
                        onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSendingOtp}
                    className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:cursor-not-allowed"
                  >
                    {isSendingOtp ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sending Verification Code...</span>
                      </>
                    ) : (
                      <>
                        <span>Send 6-Digit OTP Verification</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => switchAuthMode('login')}
                      className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      Already registered? Log in with password →
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 2: Enter & Verify 6-Digit OTP */}
              {signUpStep === 'otp' && (
                <form onSubmit={handleVerifyOTPSubmit} className="space-y-4 animate-in fade-in">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400">
                        <KeyRound className="w-4 h-4" />
                      </div>
                      <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                        Enter 6-Digit Sign-Up OTP
                      </h2>
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Step 2 of 2: A verification code was dispatched to <span className="font-semibold text-zinc-800 dark:text-zinc-200">{signUpEmail}</span>.
                    </p>
                  </div>

                  {/* Dev / Production Demo Auto-Fill Banner */}
                  {activeCode && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-800 text-xs flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">⚡ Test Code (SMTP Simulated Mode)</span>
                        <div className="text-blue-900 dark:text-blue-200 font-mono font-bold text-sm tracking-widest">{activeCode}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVerificationCode(activeCode)}
                        className="px-2.5 py-1 text-[11px] font-bold bg-amber-600 text-white rounded-lg hover:bg-amber-700 cursor-pointer shadow-2xs"
                      >
                        Auto-Fill Code
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Verification Code
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="6-digit code"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-4 py-3 text-center text-lg tracking-[0.35em] font-mono font-bold rounded-xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      autoFocus
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifyingOtp}
                    className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isVerifyingOtp ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying Code...</span>
                      </>
                    ) : (
                      <>
                        <BadgeCheck className="w-4 h-4" />
                        <span>Verify Code & Complete Sign Up</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSignUpStep('details');
                        setErrorMessage(null);
                      }}
                      className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      ← Back to Details
                    </button>

                    <button
                      type="button"
                      onClick={handleResendOTP}
                      disabled={isResending || cooldown > 0}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed"
                    >
                      <RefreshCw className={`w-3 h-3 ${isResending ? 'animate-spin' : ''}`} />
                      <span>{cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}</span>
                    </button>
                  </div>
                </form>
              )}

            </div>
          )}

        </div>

        {/* Collapsible Demo Quick-Select Evaluator Drawer */}
        <div className="bg-white/80 dark:bg-zinc-900/80 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 shadow-xs">
          <button
            type="button"
            onClick={() => setShowRosterQuickSelect(!showRosterQuickSelect)}
            className="w-full flex items-center justify-between text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-600" />
              <span>Demo Quick-Access (Select Role for Evaluation)</span>
            </div>
            {showRosterQuickSelect ? <ChevronUp className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
          </button>

          {showRosterQuickSelect && (
            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-2 animate-in fade-in">
              {users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setCurrentUser(u);
                    setSuccessMessage(`Signed in as ${u.name} (${u.role})`);
                    setTimeout(() => router.push('/'), 500);
                  }}
                  className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-300 text-left transition-colors flex items-center gap-2.5 cursor-pointer"
                >
                  <img
                    src={u.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                    alt={u.name}
                    className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1 truncate">
                    <div className="text-xs font-bold text-zinc-900 dark:text-white truncate">{u.name}</div>
                    <div className="text-[10px] text-zinc-500 capitalize truncate">{u.role.replace('_', ' ')}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Security & Verification Footer Note */}
        <div className="text-center text-[11px] text-zinc-400 space-y-1">
          <p>TUMCREATE Progress Platform • Supabase Auth Free Tier Architecture</p>
          <p>Institutional authentication governed under TUM & Singapore Research Data Regulations.</p>
        </div>

      </div>

    </div>
  );
}
