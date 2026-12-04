import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { theatreOperationsService } from '../../services/theatreOperationsService';
import {
  Film,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Eye,
  EyeOff,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  ChevronRight,
  KeyRound,
  ShieldCheck,
  Lock
} from 'lucide-react';

export const WelcomeEntryScreen: React.FC = () => {
  const {
    login,
    verifyAdminOtp,
    resendAdminOtp,
    openRegistration,
    checkApplicationStatus,
    requestPasswordReset,
    resetPassword
  } = useApp();

  // Super Admin MFA OTP Verification Modal State
  const [adminOtpOpen, setAdminOtpOpen] = useState(false);
  const [adminChallengeToken, setAdminChallengeToken] = useState('');
  const [adminOtpInput, setAdminOtpInput] = useState('');
  const [adminOtpDestination, setAdminOtpDestination] = useState('');
  const [adminOtpDevHint, setAdminOtpDevHint] = useState('');
  const [adminOtpInfo, setAdminOtpInfo] = useState('');
  const [adminOtpError, setAdminOtpError] = useState<string | null>(null);
  const [adminOtpLoading, setAdminOtpLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<'LOGIN' | 'STATUS_TRACKER' | 'ACTIVATE_MANAGER'>('LOGIN');

  // Manager Activation State
  const [actToken, setActToken] = useState('');
  const [actEmail, setActEmail] = useState('');
  const [actPassword, setActPassword] = useState('');
  const [actConfirmPassword, setActConfirmPassword] = useState('');
  const [actInfo, setActInfo] = useState<any | null>(null);
  const [actError, setActError] = useState<string | null>(null);
  const [actSuccess, setActSuccess] = useState<string | null>(null);
  const [actLoading, setActLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tok = params.get('token');
    const mail = params.get('email');
    if (tok) {
      setActToken(tok);
      if (mail) setActEmail(mail);
      setActiveTab('ACTIVATE_MANAGER');
      theatreOperationsService
        .verifyManagerActivation(tok)
        .then((info) => {
          setActInfo(info);
          if (info?.email) setActEmail(info.email);
        })
        .catch((err) => setActError(err.message || 'Activation token invalid or expired'));
    }
  }, []);

  const handleVerifyInviteToken = async () => {
    if (!actToken.trim()) return;
    setActError(null);
    setActLoading(true);
    try {
      const info = await theatreOperationsService.verifyManagerActivation(actToken.trim());
      setActInfo(info);
      if (info?.email) setActEmail(info.email);
    } catch (err: any) {
      setActError(err.message || 'Invalid activation token');
    } finally {
      setActLoading(false);
    }
  };

  const handleActivateManagerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActError(null);
    if (actPassword.length < 8) {
      setActError('Password must be at least 8 characters long.');
      return;
    }
    if (actPassword !== actConfirmPassword) {
      setActError('Passwords do not match.');
      return;
    }
    setActLoading(true);
    try {
      const res = await theatreOperationsService.activateManagerAccount({
        token: actToken.trim(),
        password: actPassword,
        email: actEmail.trim() || undefined
      });
      setActSuccess(res.message || 'Manager account activated! You can now sign in with your password.');
      setIdentifier(actEmail.trim() || res.partner?.email || '');
      setPassword(actPassword);
      setTimeout(() => {
        setActiveTab('LOGIN');
      }, 1500);
    } catch (err: any) {
      setActError(err.message || 'Activation failed.');
    } finally {
      setActLoading(false);
    }
  };

  // Single Common Login Form
  const [identifier, setIdentifier] = useState('9491336996');
  const [password, setPassword] = useState('Partner@123');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Application Status Lookup
  const [statusSearchQuery, setStatusSearchQuery] = useState('');
  const [searchedPartner, setSearchedPartner] = useState<any | null>(null);
  const [statusSearchError, setStatusSearchError] = useState<string | null>(null);
  const [isSearchingStatus, setIsSearchingStatus] = useState(false);

  // Password Recovery Wizard (3-Step: Request -> Verify & Set New Password -> Success)
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'REQUEST' | 'VERIFY' | 'SUCCESS'>('REQUEST');
  const [forgotContact, setForgotContact] = useState('9491336996');
  const [forgotOtp, setForgotOtp] = useState('123456');
  const [receivedOtp, setReceivedOtp] = useState('123456');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotContact.trim()) return;
    setForgotError(null);
    setForgotLoading(true);
    try {
      const res = await requestPasswordReset(forgotContact.trim());
      if (res.success) {
        setReceivedOtp(res.otp || '123456');
        setForgotOtp(res.otp || '123456');
        if (res.resetToken) setResetToken(res.resetToken);
        setForgotStep('VERIFY');
      } else {
        setForgotError(res.message || 'Unable to locate account. Please verify your mobile number or email.');
      }
    } catch (err: any) {
      setForgotError(err.message || 'Error sending recovery instructions. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    if (!forgotOtp.trim()) {
      setForgotError('Please enter the 6-digit OTP code.');
      return;
    }
    if (forgotNewPassword.length < 6) {
      setForgotError('Password must be at least 6 characters long.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('New password and confirm password do not match.');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await resetPassword(forgotContact.trim(), forgotOtp.trim(), forgotNewPassword.trim(), resetToken);
      if (res.success) {
        setForgotSuccessMsg(res.message || 'Password reset successfully!');
        setForgotStep('SUCCESS');
        // Pre-fill the sign in form with new password
        setIdentifier(forgotContact.trim());
        setPassword(forgotNewPassword.trim());
      } else {
        setForgotError(res.message || 'Failed to reset password. Please check your OTP.');
      }
    } catch (err: any) {
      setForgotError(err.message || 'Error resetting password. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleCloseForgotModal = () => {
    setForgotModalOpen(false);
    setForgotStep('REQUEST');
    setForgotError(null);
    setForgotSuccessMsg(null);
    setForgotNewPassword('');
    setForgotConfirmPassword('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const res = await login(identifier, password);
      if (res.requiresOtp && res.challengeToken) {
        setAdminChallengeToken(res.challengeToken);
        setAdminOtpDestination(res.destination || identifier);
        setAdminOtpDevHint(res.devCode || '');
        setAdminOtpInfo(res.message || 'Enter the 4-digit OTP to unlock Super Admin Portal.');
        setAdminOtpInput('');
        setAdminOtpError(null);
        setAdminOtpOpen(true);
      } else if (!res.success && res.status) {
        // Status gated partner (PENDING, MORE_INFO_REQUIRED, REJECTED, SUSPENDED)
      } else if (!res.success) {
        setLoginError(res.message || 'Login failed. Please verify your mobile/email and password.');
      }
    } catch (err: any) {
      setLoginError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAdminOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminOtpError(null);
    if (adminOtpInput.trim().length !== 4) {
      setAdminOtpError('Please enter the 4-digit security OTP.');
      return;
    }
    setAdminOtpLoading(true);
    try {
      const res = await verifyAdminOtp(adminChallengeToken, adminOtpInput.trim());
      if (res.success) {
        setAdminOtpOpen(false);
      } else {
        setAdminOtpError(res.message || 'Invalid or expired OTP code.');
      }
    } catch (err: any) {
      setAdminOtpError(err?.message || 'Error verifying OTP.');
    } finally {
      setAdminOtpLoading(false);
    }
  };

  const handleAdminOtpResend = async () => {
    setAdminOtpError(null);
    setAdminOtpLoading(true);
    try {
      const res = await resendAdminOtp(adminChallengeToken);
      if (res.success) {
        if (res.devCode) setAdminOtpDevHint(res.devCode);
        setAdminOtpInfo(res.message);
      } else {
        setAdminOtpError(res.message);
      }
    } finally {
      setAdminOtpLoading(false);
    }
  };

  const handleStatusSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusSearchQuery.trim()) return;

    setStatusSearchError(null);
    setIsSearchingStatus(true);
    setSearchedPartner(null);

    try {
      const result = await checkApplicationStatus(statusSearchQuery);
      if (result) {
        setSearchedPartner(result);
      } else {
        setStatusSearchError('No partner application found with this reference. Please check your Partner ID, email, or mobile number.');
      }
    } catch (err) {
      setStatusSearchError('Error checking status. Please try again.');
    } finally {
      setIsSearchingStatus(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center items-center py-6 px-4 sm:px-6">
      
      {/* Background ambient lighting */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-amber-500/10 via-amber-600/5 to-transparent blur-3xl rounded-full" />
        <div className="absolute bottom-10 left-10 w-72 h-72 bg-amber-500/5 blur-2xl rounded-full" />
      </div>

      <div className="w-full max-w-lg space-y-6 animate-fade-in">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 p-0.5 shadow-xl shadow-amber-500/20 flex items-center justify-center">
              <div className="w-full h-full bg-zinc-950 rounded-[14px] flex items-center justify-center">
                <Film className="w-6 h-6 text-amber-400" />
              </div>
            </div>
            <div className="text-left">
              <h1 className="text-3xl font-extrabold tracking-tight font-cinzel text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-300 to-amber-500">
                CINEVENUE
              </h1>
              <span className="text-[10px] font-bold text-amber-400/80 tracking-widest uppercase block -mt-1 font-sans">
                PARTNER PLATFORM
              </span>
            </div>
          </div>

          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            Authorized sign-in gateway for CineVenue business partners & administrators.
          </p>
        </div>

        {/* Central Card Container */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-sm space-y-6">
          
          {/* Top Bar Switcher: Sign In vs Track Status */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800/80">
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('LOGIN')}
                className={`px-3.5 py-2 rounded-xl font-semibold transition-colors cursor-pointer ${
                  activeTab === 'LOGIN'
                    ? 'bg-zinc-800 text-amber-300 border border-amber-500/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Sign In
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('STATUS_TRACKER')}
                className={`px-3.5 py-2 rounded-xl font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'STATUS_TRACKER'
                    ? 'bg-zinc-800 text-amber-300 border border-amber-500/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Track Status</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('ACTIVATE_MANAGER')}
                className={`px-3.5 py-2 rounded-xl font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'ACTIVATE_MANAGER'
                    ? 'bg-zinc-800 text-amber-300 border border-amber-500/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Activate Manager</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openRegistration}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-semibold transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Register Business</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* TAB 1: COMMON SINGLE LOGIN FORM */}
          {activeTab === 'LOGIN' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold font-cinzel text-zinc-100">
                  Account Sign In
                </h2>
              </div>

              {loginError && (
                <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                  <div>{loginError}</div>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider">
                    Mobile Number or Email Address
                  </label>
                  <input
                    type="text"
                    value={identifier}
                    onChange={e => setIdentifier(e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setForgotModalOpen(true)}
                      className="text-[11px] text-amber-400 hover:text-amber-300 font-medium transition-colors cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      className="w-full px-4 py-3 pr-10 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isLoggingIn ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Verifying Credentials...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to Platform</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-3 border-t border-zinc-800/80 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span className="flex items-center gap-1.5 text-zinc-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>256-Bit Encrypted · Role-Based Routing</span>
                  </span>
                </div>

                {/* Quick Credentials Assistance */}
                <div className="p-2.5 bg-zinc-950/80 border border-zinc-800/80 rounded-xl text-[11px] flex flex-wrap items-center justify-between gap-2">
                  <div className="text-zinc-400">
                    <span className="text-zinc-300 font-semibold">Registered Partner:</span>{' '}
                    <span className="font-mono text-amber-400">9491336996</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier('9491336996');
                      setPassword('Partner@123');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-semibold cursor-pointer transition-colors"
                  >
                    Use Password (Partner@123)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ADMIN-PROVISIONED MANAGER ACTIVATION */}
          {activeTab === 'ACTIVATE_MANAGER' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold font-cinzel text-zinc-100">
                  Activate Manager Account
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Enter the activation token provided by Super Admin to set your personal password and access your assigned theatre.
                </p>
              </div>

              {actError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300">
                  {actError}
                </div>
              )}
              {actSuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300">
                  {actSuccess}
                </div>
              )}

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider">Activation Token</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={actToken}
                      onChange={(e) => setActToken(e.target.value)}
                      placeholder="Paste Super Admin activation token..."
                      className="flex-1 px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 font-mono focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyInviteToken}
                      disabled={actLoading || !actToken.trim()}
                      className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold hover:bg-amber-500/20 cursor-pointer"
                    >
                      Verify
                    </button>
                  </div>
                </div>

                {actInfo && (
                  <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-xs space-y-1">
                    <div className="font-bold text-amber-300">{actInfo.fullName} ({actInfo.employeeId})</div>
                    <div className="text-zinc-400">Theatre: {actInfo.theatreName} • Role: {actInfo.assignedRole}</div>
                    <div className="text-zinc-500">Assigned Screens: {(actInfo.assignedScreens || []).join(', ')}</div>
                  </div>
                )}

                <form onSubmit={handleActivateManagerSubmit} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider">Work Email</label>
                    <input
                      type="email"
                      value={actEmail}
                      onChange={(e) => setActEmail(e.target.value)}
                      placeholder="manager@theatre.com"
                      required
                      className="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider">Set Your Password (min 8 chars)</label>
                    <input
                      type="password"
                      value={actPassword}
                      onChange={(e) => setActPassword(e.target.value)}
                      required
                      minLength={8}
                      className="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider">Confirm Password</label>
                    <input
                      type="password"
                      value={actConfirmPassword}
                      onChange={(e) => setActConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                      className="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={actLoading}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-zinc-950 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    {actLoading ? 'Activating Account...' : 'Set Password & Activate Manager Account'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 2: APPLICATION STATUS TRACKER */}
          {activeTab === 'STATUS_TRACKER' && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-xl font-bold font-cinzel text-zinc-100 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-400" />
                  <span>Application Status Tracker</span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Track your registration review status and Founder verification progress.
                </p>
              </div>

              {/* Search Bar */}
              <form onSubmit={handleStatusSearch} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    value={statusSearchQuery}
                    onChange={e => setStatusSearchQuery(e.target.value)}
                    placeholder="Enter Partner ID, mobile number, or email"
                    className="w-full pl-10 pr-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-amber-500 transition-colors"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearchingStatus}
                  className="px-6 py-3 rounded-xl bg-amber-500 text-zinc-950 font-bold text-xs uppercase tracking-wider hover:bg-amber-400 transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {isSearchingStatus ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>Check Status</span>
                </button>
              </form>

              {statusSearchError && (
                <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-amber-300 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                  <div>{statusSearchError}</div>
                </div>
              )}

              {/* Searched Result Card */}
              {searchedPartner && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-4 animate-fade-in">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
                    <div>
                      <span className="text-[10px] font-mono text-zinc-400">REF: {searchedPartner.id}</span>
                      <h3 className="text-lg font-bold text-zinc-100">{searchedPartner.businessName}</h3>
                      <div className="text-xs text-zinc-400">Owner: {searchedPartner.ownerName} · {searchedPartner.city}</div>
                    </div>

                    {/* Status Tag */}
                    <div>
                      {searchedPartner.status === 'APPROVED' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          APPROVED & ACTIVE
                        </span>
                      )}
                      {(searchedPartner.status === 'PENDING' || searchedPartner.status === 'UNDER_REVIEW') && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          <Clock className="w-3.5 h-3.5 animate-pulse" />
                          PENDING VERIFICATION
                        </span>
                      )}
                      {searchedPartner.status === 'MORE_INFO_REQUIRED' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30">
                          <HelpCircle className="w-3.5 h-3.5" />
                          MORE INFO REQUIRED
                        </span>
                      )}
                      {searchedPartner.status === 'REJECTED' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                          <XCircle className="w-3.5 h-3.5" />
                          APPLICATION REJECTED
                        </span>
                      )}
                      {searchedPartner.status === 'SUSPENDED' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-950 text-red-400 border border-red-800">
                          <Lock className="w-3.5 h-3.5" />
                          ACCOUNT SUSPENDED
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Particulars Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800/80">
                      <div className="text-[10px] text-zinc-400 uppercase font-semibold">Category</div>
                      <div className="font-bold text-zinc-200 mt-0.5">{searchedPartner.category.replace('_', ' ')}</div>
                    </div>
                    <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800/80">
                      <div className="text-[10px] text-zinc-400 uppercase font-semibold">Applied On</div>
                      <div className="font-bold text-zinc-200 mt-0.5">{searchedPartner.appliedAt}</div>
                    </div>
                    <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800/80">
                      <div className="text-[10px] text-zinc-400 uppercase font-semibold">Tax Compliance</div>
                      <div className="font-mono text-zinc-200 mt-0.5">{searchedPartner.gstNumber || 'GST Submitted'}</div>
                    </div>
                  </div>

                  {searchedPartner.status === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setIdentifier(searchedPartner.email || searchedPartner.mobile);
                        setActiveTab('LOGIN');
                      }}
                      className="w-full py-3 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs uppercase tracking-wider hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/10"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Proceed to Sign In</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

        </div>

      </div>

      {/* Password Recovery Modal (3-Step Interactive Workflow) */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
              <h3 className="text-base sm:text-lg font-bold font-cinzel text-zinc-100 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-400" />
                <span>Account Password Recovery</span>
              </h3>
              <button
                type="button"
                onClick={handleCloseForgotModal}
                className="text-zinc-400 hover:text-zinc-200 text-sm font-bold p-1 cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {forgotError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                <div>{forgotError}</div>
              </div>
            )}

            {/* STEP 1: REQUEST OTP */}
            {forgotStep === 'REQUEST' && (
              <form onSubmit={handleRequestOtp} className="space-y-4 text-xs">
                <p className="text-zinc-400 leading-relaxed">
                  Enter your registered mobile number or email address. We will generate and dispatch a secure 6-digit recovery OTP.
                </p>

                <div className="space-y-1">
                  <label className="font-semibold text-zinc-300">Registered Mobile or Email</label>
                  <input
                    type="text"
                    value={forgotContact}
                    onChange={e => setForgotContact(e.target.value)}
                    placeholder="e.g. 9491336996 or amarnathgattem@gmail.com"
                    required
                    className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleCloseForgotModal}
                    className="px-4 py-2 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-bold hover:bg-amber-400 transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-50"
                  >
                    {forgotLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Sending OTP...</span>
                      </>
                    ) : (
                      <>
                        <span>Send Recovery OTP</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: VERIFY OTP & SET NEW PASSWORD */}
            {forgotStep === 'VERIFY' && (
              <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-amber-300 font-semibold">Verification Code Dispatched</span>
                    <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded">
                      OTP: {receivedOtp || '123456'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Sent to <strong>{forgotContact}</strong>. Use the 6-digit OTP above to set your new password.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-zinc-300">6-Digit Verification OTP</label>
                  <input
                    type="text"
                    value={forgotOtp}
                    onChange={e => setForgotOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    required
                    maxLength={6}
                    className="w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-center font-mono text-sm tracking-widest text-amber-300 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-zinc-300">New Password</label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={forgotNewPassword}
                      onChange={e => setForgotNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      required
                      className="w-full px-4 py-2.5 pr-10 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-amber-500 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-2.5 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-zinc-300">Confirm New Password</label>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={forgotConfirmPassword}
                    onChange={e => setForgotConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    required
                    className="w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotStep('REQUEST')}
                    className="text-zinc-400 hover:text-zinc-200 text-xs cursor-pointer"
                  >
                    ← Change Contact
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-bold hover:bg-amber-400 transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-50"
                  >
                    {forgotLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Updating Password...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Update & Save Password</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: SUCCESS CONFIRMATION */}
            {forgotStep === 'SUCCESS' && (
              <div className="space-y-4 text-center py-2 text-xs">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-bold text-zinc-100 text-base font-cinzel">Password Updated Successfully</h4>
                  <p className="text-zinc-400 text-xs leading-relaxed max-w-xs mx-auto">
                    {forgotSuccessMsg || 'Your new credentials are now active.'} Click below to sign in directly to your CineVenue Partner dashboard.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    handleCloseForgotModal();
                    // Attempt immediate login with the new password
                    if (identifier && password) {
                      await login(identifier, password);
                    }
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 font-bold uppercase tracking-wider text-xs transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Sign In Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUPER ADMIN 2-FACTOR OTP VERIFICATION MODAL */}
      {/* ===================================================================== */}
      {adminOtpOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-zinc-900 border border-amber-500/40 rounded-3xl p-6 shadow-2xl space-y-5 relative">
            <button
              type="button"
              onClick={() => {
                setAdminOtpOpen(false);
                setAdminOtpError(null);
              }}
              className="absolute right-4 top-4 text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Close Admin OTP Verification"
            >
              <XCircle className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 pr-8">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold font-cinzel text-zinc-100">
                  Super Admin OTP Verification
                </h3>
                <p className="text-[11px] text-zinc-400">
                  2-Step verification required before unlocking Platform Hub
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-emerald-950/30 border border-emerald-500/30 rounded-xl text-xs text-emerald-200 space-y-1">
              <p>{adminOtpInfo || `A 4-digit OTP has been sent to ${adminOtpDestination}.`}</p>
              {adminOtpDevHint && (
                <p className="text-[11px] font-mono text-amber-300">
                  Verification OTP: <strong className="tracking-widest">{adminOtpDevHint}</strong>
                </p>
              )}
            </div>

            {adminOtpError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{adminOtpError}</span>
              </div>
            )}

            <form onSubmit={handleAdminOtpSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider">
                  Enter 4-Digit Security OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={adminOtpInput}
                  onChange={e => setAdminOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  required
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-center text-lg font-mono font-bold tracking-[0.6em] text-amber-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={adminOtpLoading || adminOtpInput.length !== 4}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 font-bold uppercase tracking-wider text-xs transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {adminOtpLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying OTP...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Verify OTP & Unlock Admin Hub</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-[11px] pt-1">
                <button
                  type="button"
                  onClick={handleAdminOtpResend}
                  disabled={adminOtpLoading}
                  className="text-amber-400 hover:text-amber-300 font-semibold hover:underline cursor-pointer"
                >
                  Resend OTP Code
                </button>
                <button
                  type="button"
                  onClick={() => setAdminOtpOpen(false)}
                  className="text-zinc-400 hover:text-zinc-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
