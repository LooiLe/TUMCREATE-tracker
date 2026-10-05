'use client';

import React, { useState } from 'react';
import { useStore } from '@/lib/store';
import { User, UserRole } from '@/types';
import { 
  ALLOWED_INSTITUTIONAL_DOMAINS, 
  isAllowedInstitutionalEmail, 
  extractEmailDomain,
  generateVerificationCode
} from '@/lib/auth-config';
import { 
  ShieldCheck, 
  UserPlus, 
  Sparkles, 
  X, 
  ArrowRight,
  Lock,
  CheckCircle2,
  AlertCircle,
  Mail,
  KeyRound,
  RefreshCw,
  Eye,
  EyeOff
} from 'lucide-react';

interface SSOModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SSOModal({ isOpen, onClose }: SSOModalProps) {
  const { users, currentUser, setCurrentUser, addUser, logAudit, workingAreas } = useStore();
  const [activeTab, setActiveTab] = useState<'verify_signin' | 'register'>('verify_signin');

  // Step state for Sign-In tab: 'email' | 'verify' | 'password'
  const [signInStep, setSignInStep] = useState<'email' | 'verify' | 'password'>('email');
  const [signInEmail, setSignInEmail] = useState('');
  const [signInCode, setSignInCode] = useState('');
  const [activeCode, setActiveCode] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [identifiedUser, setIdentifiedUser] = useState<User | null>(null);

  // States for Registration tab: 'email' | 'verify' | 'profile'
  const [regStep, setRegStep] = useState<'email' | 'verify' | 'profile'>('email');
  const [regEmail, setRegEmail] = useState('');
  const [regCode, setRegCode] = useState('');
  const [activeRegCode, setActiveRegCode] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('research_fellow');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('CREATE Tower, Level 10');
  const [bio, setBio] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [workingAreaIds, setWorkingAreaIds] = useState<string[]>(['general']);

  const toggleWorkingArea = (id: string) => {
    if (workingAreaIds.includes(id)) {
      if (workingAreaIds.length <= 1) {
        setErrorMsg('At least one assigned working area or leadership role is required.');
        return;
      }
      setWorkingAreaIds(workingAreaIds.filter(a => a !== id));
      setErrorMsg(null);
    } else {
      setWorkingAreaIds([...workingAreaIds, id]);
      setErrorMsg(null);
    }
  };

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  // --- Sign In Flow Handlers ---
  const handleSendSignInCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = signInEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg('Please enter your institutional email address.');
      return;
    }

    if (!isAllowedInstitutionalEmail(cleanEmail)) {
      const domain = extractEmailDomain(cleanEmail) || 'unrecognized';
      setErrorMsg(`Domain @${domain} is not authorized. Permitted: @${ALLOWED_INSTITUTIONAL_DOMAINS.join(', @')}`);
      return;
    }

    const found = users.find(u => u.email.toLowerCase() === cleanEmail);
    setIdentifiedUser(found || null);

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Failed to dispatch verification code.');
        return;
      }
      setActiveCode(data.devCode || '');
      setSignInCode('');
      setSignInStep('verify');
      setSuccessMsg(data.message || `Verification code sent to ${cleanEmail}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error sending verification code.');
    }
  };

  const handleVerifySignInCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanCode = signInCode.trim();
    if (cleanCode.length !== 6) {
      setErrorMsg('Please enter the complete 6-digit code.');
      return;
    }

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: signInEmail.trim().toLowerCase(), code: cleanCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Invalid verification code.');
        return;
      }

      if (identifiedUser) {
        setSignInStep('password');
        setSuccessMsg('Email verified. Please enter password.');
      } else {
        // If user doesn't exist yet, seamlessly redirect to registration tab with verified email
        setRegEmail(signInEmail);
        setActiveRegCode(cleanCode);
        setRegStep('profile');
        setActiveTab('register');
        setSuccessMsg('Email verified! Complete your profile details below.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error communicating with verification service.');
    }
  };

  const handleCompletePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!signInPassword.trim()) {
      setErrorMsg('Please enter your password.');
      return;
    }

    if (!identifiedUser) return;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: identifiedUser.email,
          password: signInPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Incorrect password.');
        return;
      }

      const authenticatedUser: User = data.user;
      setCurrentUser(authenticatedUser);
      logAudit({
        action: 'login_email_code',
        targetType: 'user',
        targetId: authenticatedUser.id,
        details: `Signed in via verified email code and password (${authenticatedUser.email})`
      });
      setSuccessMsg(`Welcome back, ${authenticatedUser.name}!`);
      setTimeout(() => {
        onClose();
        setSuccessMsg(null);
      }, 700);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error communicating with authentication service.');
    }
  };

  // --- Registration Flow Handlers ---
  const handleSendRegCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = regEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg('Please enter your institutional email.');
      return;
    }

    if (!isAllowedInstitutionalEmail(cleanEmail)) {
      const domain = extractEmailDomain(cleanEmail) || 'unrecognized';
      setErrorMsg(`Domain @${domain} is not authorized.`);
      return;
    }

    if (users.some(u => u.email.toLowerCase() === cleanEmail)) {
      setErrorMsg('An account with this email already exists. Please use the Sign In tab.');
      return;
    }

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Failed to dispatch verification code.');
        return;
      }
      setActiveRegCode(data.devCode || '');
      setRegCode('');
      setRegStep('verify');
      setSuccessMsg(data.message || `Verification code sent to ${cleanEmail}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error sending verification code.');
    }
  };

  const handleVerifyRegCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanCode = regCode.trim();
    if (cleanCode.length !== 6) {
      setErrorMsg('Please enter the 6-digit code.');
      return;
    }

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail.trim().toLowerCase(), code: cleanCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Invalid verification code.');
        return;
      }

      setRegStep('profile');
      setSuccessMsg('Email verified! Set your password and complete profile details.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Error communicating with verification service.');
    }
  };


  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!regPassword.trim() || regPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    if (!name.trim() || !regEmail.trim()) {
      setErrorMsg('Please fill in Name and Institutional Email.');
      return;
    }

    const skills = skillsInput
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    if (workingAreaIds.length === 0) {
      setErrorMsg('Please select at least one assigned working area or leadership role.');
      return;
    }

    const newUser: User = {
      id: `user-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      email: regEmail.trim().toLowerCase(),
      password: regPassword,
      role,
      availabilityStatus: 'active',
      title: title.trim() || 'Research Associate',
      location: location.trim(),
      bio: bio.trim() || 'TUMCREATE Researcher contributing to interdisciplinary research initiatives.',
      skills: skills.length > 0 ? skills : ['Interdisciplinary Research', 'TUMCREATE Initiatives'],
      primaryWorkingAreaId: workingAreaIds[0] || 'general',
      workingAreaIds: workingAreaIds,
      avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`
    };

    // Persist to Supabase with password hashing
    try {
      fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newUser,
          password: regPassword,
        }),
      }).catch(err => console.error('Failed to sync registered user to Supabase:', err));
    } catch (err) {
      console.error(err);
    }

    addUser(newUser);
    setCurrentUser(newUser);
    logAudit({
      action: 'register_email_code',
      targetType: 'user',
      targetId: newUser.id,
      details: `Self-service onboarding completed after email code verification`
    });

    setSuccessMsg(`Welcome to TUMCREATE Progress, ${newUser.name}!`);
    setTimeout(() => {
      onClose();
      setSuccessMsg(null);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-zinc-950/75 backdrop-blur-xs flex min-h-screen items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150">
      
      {/* Click outside to close */}
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col max-h-[88vh] my-auto overflow-hidden z-10">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/80 dark:bg-zinc-850 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
                  Institutional Email Verification
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  OTP Code
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Secure 6-digit email code authentication for TUMCREATE researchers.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Toggle Navigation */}
        <div className="flex border-b border-zinc-200 dark:border-zinc-800 px-5 bg-zinc-50/40 dark:bg-zinc-900/60 flex-shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('verify_signin');
              setErrorMsg(null);
            }}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'verify_signin'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>1. Email Code Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('register');
              setErrorMsg(null);
            }}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'register'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>2. New Researcher Registration</span>
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">

          {/* Feedback messages */}
          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 rounded-xl border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 rounded-xl border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: Sign In Flow */}
          {activeTab === 'verify_signin' && (
            <div className="space-y-4">
              {signInStep === 'email' && (
                <form onSubmit={handleSendSignInCode} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Institutional Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. markus.weber@tum-create.edu.sg"
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                    />
                    <span className="text-[11px] text-zinc-400 mt-1 block">
                      Whitelisted domains: @tum-create.edu.sg, @computing.smu.edu.sg, etc.
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Send Verification Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {signInStep === 'verify' && (
                <form onSubmit={handleVerifySignInCode} className="space-y-4">
                  {activeCode && (
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900 text-xs flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">Demo Code Inbox</span>
                        <div className="text-blue-900 dark:text-blue-200 font-mono font-bold tracking-widest">{activeCode}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSignInCode(activeCode)}
                        className="px-2.5 py-1 text-[11px] font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
                      >
                        Auto-Fill
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Enter 6-Digit Code sent to {signInEmail}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="e.g. 123456"
                      value={signInCode}
                      onChange={(e) => setSignInCode(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3.5 py-2.5 text-center text-base tracking-[0.3em] font-mono font-bold rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                      autoFocus
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSignInStep('email')}
                      className="flex-1 py-2 px-3 rounded-xl text-xs border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="flex-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verify Code</span>
                    </button>
                  </div>
                </form>
              )}

              {signInStep === 'password' && identifiedUser && (
                <form onSubmit={handleCompletePasswordLogin} className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl border border-zinc-200 dark:border-zinc-700">
                    <img
                      src={identifiedUser.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                      alt={identifiedUser.name}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                    <div>
                      <div className="text-xs font-bold text-zinc-900 dark:text-white">{identifiedUser.name}</div>
                      <div className="text-[10px] text-zinc-500">{identifiedUser.email}</div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Enter Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Enter password"
                        value={signInPassword}
                        onChange={(e) => setSignInPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 pr-10"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Sign In</span>
                  </button>
                </form>
              )}

              {/* Roster Quick Switcher */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <label className="block text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mb-2">
                  Or Quick-Switch to Active Researcher:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {users.slice(0, 4).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setCurrentUser(u);
                        setSuccessMsg(`Switched to ${u.name}`);
                        setTimeout(() => {
                          onClose();
                          setSuccessMsg(null);
                        }, 500);
                      }}
                      className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-left flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <img
                        src={u.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                        alt={u.name}
                        className="w-6 h-6 rounded-full object-cover"
                      />
                      <div className="min-w-0 flex-1 truncate">
                        <div className="text-xs font-bold text-zinc-900 dark:text-white truncate">{u.name}</div>
                        <div className="text-[10px] text-zinc-500 truncate">{u.role.replace('_', ' ')}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Registration Flow */}
          {activeTab === 'register' && (
            <div className="space-y-4">
              {regStep === 'email' && (
                <form onSubmit={handleSendRegCode} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Institutional Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. new.researcher@tum-create.edu.sg"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Verify Institutional Email</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {regStep === 'verify' && (
                <form onSubmit={handleVerifyRegCode} className="space-y-4">
                  {activeRegCode && (
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900 text-xs flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">Demo Code Inbox</span>
                        <div className="text-blue-900 dark:text-blue-200 font-mono font-bold tracking-widest">{activeRegCode}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRegCode(activeRegCode)}
                        className="px-2.5 py-1 text-[11px] font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
                      >
                        Auto-Fill
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Enter 6-Digit Verification Code
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="e.g. 123456"
                      value={regCode}
                      onChange={(e) => setRegCode(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3.5 py-2.5 text-center text-base tracking-[0.3em] font-mono font-bold rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                      autoFocus
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRegStep('email')}
                      className="flex-1 py-2 px-3 rounded-xl text-xs border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="flex-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verify & Continue</span>
                    </button>
                  </div>
                </form>
              )}

              {regStep === 'profile' && (
                <form onSubmit={handleRegister} className="space-y-4 animate-in fade-in">
                  {/* Password section */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl border border-zinc-200 dark:border-zinc-700">
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                        Set Password *
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="At least 6 chars"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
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
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  </div>

                  {/* Profile Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Dr. Felix Meier"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                        System Role
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                      >
                        <option value="pi">Principal Investigator (PI)</option>
                        <option value="research_fellow">Research Fellow</option>
                        <option value="research_engineer">Research Engineer</option>
                        <option value="research_associate">Research Associate</option>
                        <option value="research_assistant">Research Assistant</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      Academic Designation / Title
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Senior Postdoctoral Fellow"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                        Assigned Working Area / Research Track <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[10px] text-zinc-400 font-medium">Minimally 1 required</span>
                    </div>

                    <div className="space-y-1.5 max-h-48 overflow-y-auto p-1.5 bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-700">
                      {/* General Leadership Option */}
                      <div
                        onClick={() => toggleWorkingArea('general')}
                        className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors text-xs border ${
                          workingAreaIds.includes('general')
                            ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-800 text-purple-900 dark:text-purple-200 font-semibold'
                            : 'bg-white dark:bg-zinc-850 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={workingAreaIds.includes('general')}
                          onChange={() => {}}
                          className="mt-0.5 rounded text-purple-600 focus:ring-purple-500 pointer-events-none"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-extrabold uppercase tracking-wider bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300">
                              Leadership
                            </span>
                            <span className="truncate">Cross-Track / General Leadership</span>
                          </div>
                          <p className="text-[10px] font-normal text-zinc-500 dark:text-zinc-400 mt-0.5">
                            PI, Project Management, and cross-cutting research initiatives.
                          </p>
                        </div>
                      </div>

                      {/* Research Tracks */}
                      {workingAreas.map((w, idx) => {
                        const isChecked = workingAreaIds.includes(w.id);
                        return (
                          <div
                            key={w.id}
                            onClick={() => toggleWorkingArea(w.id)}
                            className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors text-xs border ${
                              isChecked
                                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-900 dark:text-blue-200 font-semibold'
                                : 'bg-white dark:bg-zinc-850 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 pointer-events-none"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-extrabold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
                                  Track {idx + 1}
                                </span>
                                <span className="truncate">{w.name}</span>
                              </div>
                              {w.description && (
                                <p className="text-[10px] font-normal text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                                  {w.description}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      Skills & Technical Domains (comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Battery Modeling, PyTorch, Thermal Simulation"
                      value={skillsInput}
                      onChange={(e) => setSkillsInput(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setRegStep('verify')}
                      className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      ← Back
                    </button>

                    <button
                      type="submit"
                      className="py-2.5 px-5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Complete Registration</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
