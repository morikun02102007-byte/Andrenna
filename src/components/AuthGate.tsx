import React, { useEffect, useState } from 'react';
import { useSignIn, useSignUp } from '@clerk/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  MailCheck,
  RefreshCw,
  Upload,
} from 'lucide-react';
import {
  GENDER_OPTIONS,
  PRESET_AVATARS,
  PRESET_COVERS,
  type Profile,
} from '../types/andrenna';
import {
  checkLocalEmailDuplicate,
  mapClerkError,
  savePendingClerkSignup,
  signInLocalFallback,
  signUpLocalFallback,
} from '../lib/andrennaService';
import {
  CURRENT_PRIVACY_VERSION,
  CURRENT_TERMS_VERSION,
} from '../data/legalDocuments';
import { useLanguage } from '../lib/i18n';
import { translateGender, translatePresetCover } from '../lib/i18nPages';
import { LanguageSwitcher } from './LanguageSwitcher';
import { LegalCenterView } from './LegalCenterView';
import { MinimalFooter, type InfoRoute } from './MinimalFooter';
import { ThemeSwitcher } from './ThemeSwitcher';

interface AuthGateProps {
  clerkEnabled: boolean;
  initialView?: 'signin' | 'signup';
  backButtonLabel?: string;
  onBackToLanding: () => void;
  onLocalAuthenticated: (profile: Profile) => void;
}

async function compressImageFile(
  file: File,
  maxWidth: number,
  maxHeight: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Không thể đọc ảnh này.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Không thể tải tệp ảnh.'));
    reader.readAsDataURL(file);
  });
}

interface AuthUIProps {
  mode: 'clerk' | 'local';
  initialView: 'signin' | 'signup';
  backButtonLabel?: string;
  onBackToLanding: () => void;
  onLocalAuthenticated: (profile: Profile) => void;
  clerkSignIn?: ReturnType<typeof useSignIn>;
  clerkSignUp?: ReturnType<typeof useSignUp>;
}

const AuthGateInner: React.FC<AuthUIProps> = ({
  mode,
  initialView,
  backButtonLabel,
  onBackToLanding,
  onLocalAuthenticated,
  clerkSignIn,
  clerkSignUp,
}) => {
  const { language, pages } = useLanguage();
  const a = pages.authFull;

  const [view, setView] = useState<'signin' | 'signup' | 'forgot'>(initialView);
  const [signUpStep, setSignUpStep] = useState<1 | 2 | 3 | 4>(1);

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [signInFactorMode, setSignInFactorMode] = useState<null | 'first' | 'second'>(null);
  const [signInOtpCode, setSignInOtpCode] = useState('');

  // Forgot Password state (Clerk OTP code reset)
  const [forgotStep, setForgotStep] = useState<'email' | 'code'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  // Sign Up Step 1: Account
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Sign Up Step 2: Personal Info
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [gender, setGender] = useState('prefer_not_to_say');

  // Sign Up Step 3: Profile Setup (Avatar + Cover)
  const [selectedPresetAvatar, setSelectedPresetAvatar] = useState<string>(
    PRESET_AVATARS[0].id
  );
  const [uploadedAvatar, setUploadedAvatar] = useState<string>('');
  const [avatarScale, setAvatarScale] = useState<number>(1);

  const [selectedPresetCover, setSelectedPresetCover] = useState<string>(
    PRESET_COVERS[0].id
  );
  const [uploadedCover, setUploadedCover] = useState<string>('');
  const [coverPosition, setCoverPosition] = useState<'top' | 'center' | 'bottom'>(
    'center'
  );

  // Sign Up Step 4: Email OTP Verification
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const [legalConsentAccepted, setLegalConsentAccepted] = useState(false);
  const [inlineLegalRoute, setInlineLegalRoute] = useState<InfoRoute | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const totalSteps = mode === 'clerk' ? 4 : 3;

  const buildPendingSignupData = () => {
    const paddedDay = birthDay.padStart(2, '0');
    const paddedMonth = birthMonth.padStart(2, '0');
    const birthDate = `${birthYear}-${paddedMonth}-${paddedDay}`;
    const finalAvatar = uploadedAvatar || `preset:${selectedPresetAvatar}`;
    const finalCover = uploadedCover || `preset:${selectedPresetCover}`;
    return {
      email: signUpEmail.trim().toLowerCase(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthDate,
      gender,
      avatarUrl: finalAvatar,
      coverUrl: finalCover,
      coverPosition,
      consentAccepted: legalConsentAccepted,
      termsVersion: CURRENT_TERMS_VERSION,
      privacyVersion: CURRENT_PRIVACY_VERSION,
      acceptedAt: new Date().toISOString(),
    };
  };

  // --- SIGN IN ---
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(a.errInvalidEmail);
      return;
    }

    if (mode === 'local') {
      setSubmitting(true);
      try {
        const res = await signInLocalFallback({
          email: cleanEmail,
          password: loginPassword,
        });
        if (res.error) setError(res.error);
        else if (res.profile) onLocalAuthenticated(res.profile);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!clerkSignIn?.signIn) {
      setError('Hệ thống xác thực đang khởi tạo, bạn thử lại sau giây lát nhé.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: pwErr } = await clerkSignIn.signIn.password({
        identifier: cleanEmail,
        password: loginPassword,
      });

      if (pwErr) {
        setError(mapClerkError(pwErr));
        return;
      }

      if (clerkSignIn.signIn.status === 'complete') {
        const { error: finErr } = await clerkSignIn.signIn.finalize();
        if (finErr) {
          setError(mapClerkError(finErr));
        }
        return;
      }

      const statusStr = clerkSignIn.signIn.status as string;
      if (statusStr === 'needs_second_factor' || statusStr === 'needs_client_trust') {
        const hasEmailCode = clerkSignIn.signIn.supportedSecondFactors?.some(
          (f) => f.strategy === 'email_code'
        );
        if (hasEmailCode) {
          const mfaApi = clerkSignIn.signIn.mfa as unknown as {
            sendEmailCode?: () => Promise<{ error: unknown | null }>;
          };
          const { error: sendErr } = mfaApi?.sendEmailCode
            ? await mfaApi.sendEmailCode()
            : await clerkSignIn.signIn.emailCode.sendCode({});
          if (sendErr) {
            setError(mapClerkError(sendErr));
            return;
          }
          setSignInFactorMode('second');
          setSignInOtpCode('');
          return;
        }
      }

      if (clerkSignIn.signIn.status === 'needs_first_factor') {
        const emailFactor = clerkSignIn.signIn.supportedFirstFactors?.find(
          (f) => f.strategy === 'email_code'
        );
        if (emailFactor && 'emailAddressId' in emailFactor) {
          const { error: sendErr } = await clerkSignIn.signIn.emailCode.sendCode({
            emailAddressId: emailFactor.emailAddressId,
          });
          if (sendErr) {
            setError(mapClerkError(sendErr));
            return;
          }
          setSignInFactorMode('first');
          setSignInOtpCode('');
          return;
        }
      }

      setError('Tài khoản yêu cầu bước xác minh bổ sung chưa được hỗ trợ.');
    } catch (err) {
      setError(mapClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignInOtpVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clerkSignIn?.signIn || !signInFactorMode) return;
    setError(null);
    setSubmitting(true);
    try {
      const code = signInOtpCode.trim();
      let verifyError: unknown | null = null;

      if (signInFactorMode === 'second') {
        const mfaApi = clerkSignIn.signIn.mfa as unknown as {
          verifyEmailCode?: (params: { code: string }) => Promise<{ error: unknown | null }>;
        };
        const res = mfaApi?.verifyEmailCode
          ? await mfaApi.verifyEmailCode({ code })
          : await clerkSignIn.signIn.emailCode.verifyCode({ code });
        verifyError = res.error;
      } else {
        const res = await clerkSignIn.signIn.emailCode.verifyCode({ code });
        verifyError = res.error;
      }

      if (verifyError) {
        setError(mapClerkError(verifyError));
        return;
      }

      if (clerkSignIn.signIn.status === 'complete') {
        const { error: finErr } = await clerkSignIn.signIn.finalize();
        if (finErr) {
          setError(mapClerkError(finErr));
        }
      } else {
        setError('Chưa hoàn tất xác minh. Bạn kiểm tra lại mã OTP nhé.');
      }
    } catch (err) {
      setError(mapClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // --- FORGOT PASSWORD ---
  const handleForgotSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setForgotSuccess(null);
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(a.errInvalidEmail);
      return;
    }

    if (mode === 'local') {
      setForgotSuccess(a.localForgotNote);
      return;
    }

    if (!clerkSignIn?.signIn) return;
    setSubmitting(true);
    try {
      const { error: createErr } = await clerkSignIn.signIn.create({
        identifier: cleanEmail,
      });
      if (createErr) {
        setError(mapClerkError(createErr));
        return;
      }

      const { error: sendErr } = await clerkSignIn.signIn.resetPasswordEmailCode.sendCode();
      if (sendErr) {
        setError(mapClerkError(sendErr));
        return;
      }

      setForgotStep('code');
      setResendCooldown(60);
      setForgotSuccess(`Mã xác nhận 6 chữ số đã được gửi tới ${cleanEmail}.`);
    } catch (err) {
      setError(mapClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clerkSignIn?.signIn) return;
    setError(null);

    if (forgotNewPassword.length < 8) {
      setError(`${a.errPassMinPrefix} 8.`);
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setError(a.errPassMismatch);
      return;
    }

    setSubmitting(true);
    try {
      if (
        clerkSignIn.signIn.status !== 'needs_new_password' &&
        clerkSignIn.signIn.status !== 'complete'
      ) {
        const { error: verifyErr } =
          await clerkSignIn.signIn.resetPasswordEmailCode.verifyCode({
            code: forgotCode.trim(),
          });
        if (verifyErr) {
          setError(mapClerkError(verifyErr));
          return;
        }
      }

      if (clerkSignIn.signIn.status === 'needs_new_password') {
        const { error: submitErr } =
          await clerkSignIn.signIn.resetPasswordEmailCode.submitPassword({
            password: forgotNewPassword,
          });
        if (submitErr) {
          setError(mapClerkError(submitErr));
          return;
        }
      }

      if (clerkSignIn.signIn.status === 'complete') {
        const { error: finErr } = await clerkSignIn.signIn.finalize();
        if (finErr) {
          setError(mapClerkError(finErr));
        }
      } else {
        setError('Không thể đặt lại mật khẩu. Vui lòng thử lại.');
      }
    } catch (err) {
      setError(mapClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // --- SIGN UP STEPS ---
  const handleNextFromStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!lastName.trim() || !firstName.trim()) {
      setError(a.errFullName);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signUpEmail.trim())) {
      setError(a.errInvalidEmail);
      return;
    }
    const minPassLen = mode === 'clerk' ? 8 : 6;
    if (signUpPassword.length < minPassLen) {
      setError(`${a.errPassMinPrefix} ${minPassLen}.`);
      return;
    }
    if (signUpPassword !== confirmPassword) {
      setError(a.errPassMismatch);
      return;
    }
    if (!legalConsentAccepted) {
      setError(a.errConsentRequired);
      return;
    }

    if (mode === 'local') {
      setSubmitting(true);
      try {
        const isDuplicate = await checkLocalEmailDuplicate(signUpEmail);
        if (isDuplicate) {
          setError(a.errDuplicateEmail);
          return;
        }
      } finally {
        setSubmitting(false);
      }
    }

    setSignUpStep(2);
  };

  const handleNextFromStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const day = Number(birthDay);
    const month = Number(birthMonth);
    const year = Number(birthYear);
    const currentYear = new Date().getFullYear();

    if (
      !Number.isInteger(day) ||
      !Number.isInteger(month) ||
      !Number.isInteger(year) ||
      day < 1 ||
      day > 31 ||
      month < 1 ||
      month > 12 ||
      year < 1920 ||
      year > currentYear - 13
    ) {
      setError(a.errBirthInvalid);
      return;
    }

    const testDate = new Date(year, month - 1, day);
    if (
      testDate.getFullYear() !== year ||
      testDate.getMonth() !== month - 1 ||
      testDate.getDate() !== day
    ) {
      setError(a.errBirthNotExist);
      return;
    }

    setSignUpStep(3);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressImageFile(file, 160, 160);
      setUploadedAvatar(compressed);
    } catch {
      setError('Không thể xử lý ảnh đại diện vừa chọn.');
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressImageFile(file, 720, 260);
      setUploadedCover(compressed);
    } catch {
      setError('Không thể xử lý ảnh bìa vừa chọn.');
    }
  };

  const handleCompleteStep3 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!legalConsentAccepted) {
      setError(a.errConsentRequired);
      return;
    }

    const pending = buildPendingSignupData();

    if (mode === 'local') {
      setSubmitting(true);
      try {
        const res = await signUpLocalFallback({
          firstName: pending.firstName,
          lastName: pending.lastName,
          email: pending.email,
          password: signUpPassword,
          birthDate: pending.birthDate,
          gender: pending.gender,
          avatarUrl: pending.avatarUrl,
          coverUrl: pending.coverUrl,
          coverPosition: pending.coverPosition,
          consentAccepted: pending.consentAccepted,
          termsVersion: pending.termsVersion,
          privacyVersion: pending.privacyVersion,
        });
        if (res.error) setError(res.error);
        else if (res.profile) onLocalAuthenticated(res.profile);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!clerkSignUp?.signUp) {
      setError('Hệ thống đăng ký đang khởi tạo, bạn thử lại sau giây lát nhé.');
      return;
    }

    setSubmitting(true);
    try {
      // Save full payload (including any uploaded base64 images) in sessionStorage before Clerk session activation
      savePendingClerkSignup(pending);

      const compactMetadata: Record<string, unknown> = {
        first_name: pending.firstName,
        last_name: pending.lastName,
        birth_date: pending.birthDate,
        gender: pending.gender,
        cover_position: pending.coverPosition,
        onboarding_completed: false,
        legal_consent: {
          terms_version: pending.termsVersion,
          privacy_version: pending.privacyVersion,
          accepted_at: pending.acceptedAt,
          source: 'signup',
        },
      };
      if (!pending.avatarUrl.startsWith('data:')) {
        compactMetadata.avatar_url = pending.avatarUrl;
      }
      if (!pending.coverUrl.startsWith('data:')) {
        compactMetadata.cover_url = pending.coverUrl;
      }

      const { error: signUpErr } = await clerkSignUp.signUp.password({
        firstName: pending.firstName,
        lastName: pending.lastName,
        emailAddress: pending.email,
        password: signUpPassword,
        unsafeMetadata: compactMetadata,
      });

      if (signUpErr) {
        setError(mapClerkError(signUpErr));
        return;
      }

      if (clerkSignUp.signUp.missingFields?.includes('legal_accepted' as never)) {
        const { error: legalErr } = await clerkSignUp.signUp.update({
          legalAccepted: pending.consentAccepted,
        });
        if (legalErr) {
          setError(mapClerkError(legalErr));
          return;
        }
      }

      if (clerkSignUp.signUp.status === 'complete') {
        const { error: finErr } = await clerkSignUp.signUp.finalize();
        if (finErr) {
          setError(mapClerkError(finErr));
        }
        return;
      }

      // Trigger Email OTP verification code via Clerk Core 3
      const { error: sendErr } = await clerkSignUp.signUp.verifications.sendEmailCode();
      if (sendErr) {
        setError(mapClerkError(sendErr));
        return;
      }

      setOtpCode('');
      setResendCooldown(60);
      setSignUpStep(4);
    } catch (err) {
      setError(mapClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySignUpOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clerkSignUp?.signUp) return;
    setError(null);

    const cleanCode = otpCode.trim();
    if (cleanCode.length < 6) {
      setError(a.errOtp6Digits);
      return;
    }

    setSubmitting(true);
    try {
      // Re-save pending payload in case sessionStorage was cleared or retried
      savePendingClerkSignup(buildPendingSignupData());

      const { error: verifyErr } = await clerkSignUp.signUp.verifications.verifyEmailCode({
        code: cleanCode,
      });
      if (verifyErr) {
        setError(mapClerkError(verifyErr));
        return;
      }

      if (clerkSignUp.signUp.status === 'complete') {
        const { error: finErr } = await clerkSignUp.signUp.finalize();
        if (finErr) {
          setError(mapClerkError(finErr));
        }
      } else {
        setError('Xác nhận chưa hoàn tất. Bạn vui lòng kiểm tra lại mã OTP.');
      }
    } catch (err) {
      setError(mapClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendSignUpOtp = async () => {
    if (!clerkSignUp?.signUp || resendCooldown > 0) return;
    setError(null);
    setSubmitting(true);
    try {
      const { error: sendErr } = await clerkSignUp.signUp.verifications.sendEmailCode();
      if (sendErr) {
        setError(mapClerkError(sendErr));
        return;
      }
      setResendCooldown(60);
    } catch (err) {
      setError(mapClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const activePresetAvatar =
    PRESET_AVATARS.find((a) => a.id === selectedPresetAvatar) || PRESET_AVATARS[0];
  const activePresetCover =
    PRESET_COVERS.find((c) => c.id === selectedPresetCover) || PRESET_COVERS[0];

  const stepLabel = a.stepLabels[signUpStep - 1] || a.stepLabels[0];

  return (
    <div className="min-h-screen w-full bg-white dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F5F5F5] flex flex-col justify-between px-5 py-8 sm:px-10">
      {/* Minimal Floating Top Navigation */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{backButtonLabel || pages.legal.backBtn}</span>
        </button>

        <div className="flex items-center gap-2.5">
          <span className="font-display text-sm font-bold tracking-[0.14em] uppercase text-[#111111] dark:text-[#F5F5F5]">
            ANDRENNA
          </span>
          <LanguageSwitcher variant="header" />
          <ThemeSwitcher variant="icon" />
        </div>
      </div>

      {/* Centered Focused Form Container */}
      <div className="w-full max-w-md mx-auto my-auto py-10 space-y-6">
        {mode === 'local' && (
          <div className="rounded-2xl bg-[#F5F5F5] dark:bg-[#161616] px-4 py-3 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {a.localModeBanner}
          </div>
        )}

        {/* SIGN IN */}
        {view === 'signin' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                {signInFactorMode ? a.verifyLoginTitle : a.welcomeBackTitle}
              </h1>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                {signInFactorMode
                  ? `${a.verifyLoginSubtitlePrefix} ${loginEmail}`
                  : a.loginSubtitle}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl bg-red-50 dark:bg-red-950/60 px-4 py-3 text-sm text-red-900 dark:text-red-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-300" />
                <span>{error}</span>
              </div>
            )}

            {signInFactorMode ? (
              <form onSubmit={handleSignInOtpVerify} className="space-y-4">
                <div>
                  <label
                    htmlFor="signin-otp"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {a.otpCodeLabel}
                  </label>
                  <input
                    id="signin-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    value={signInOtpCode}
                    onChange={(e) => setSignInOtpCode(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[52px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-center text-lg tracking-[0.35em] font-medium text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424] tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[50px] rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span>{submitting ? a.verifying : a.verifyAndSignIn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSignInFactorMode(null);
                    setError(null);
                  }}
                  className="w-full text-xs text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
                >
                  {a.backToPassword}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {a.emailLabel}
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-neutral-500 dark:text-neutral-400"
                    >
                      {a.passwordLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(loginEmail);
                        setForgotStep('email');
                        setForgotCode('');
                        setForgotNewPassword('');
                        setForgotConfirmPassword('');
                        setError(null);
                        setForgotSuccess(null);
                        setView('forgot');
                      }}
                      className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
                    >
                      {a.forgotPasswordLink}
                    </button>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder={a.passwordPlaceholder}
                      className="w-full min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] pl-4 pr-12 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      aria-label={
                        showLoginPassword ? a.hidePasswordAria : a.showPasswordAria
                      }
                      className="absolute right-2 w-10 h-10 rounded-full flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
                    >
                      {showLoginPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[50px] mt-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span>{submitting ? a.signingIn : a.signInBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            <div className="text-center text-sm text-neutral-500 dark:text-neutral-400 pt-2">
              {a.noAccountYet}{' '}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setSignInFactorMode(null);
                  setSignUpStep(1);
                  setView('signup');
                }}
                className="font-medium text-[#111111] dark:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
              >
                {a.createNewAccountLink}
              </button>
            </div>
          </div>
        )}

        {/* FORGOT PASSWORD */}
        {view === 'forgot' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                {a.forgotTitle}
              </h1>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                {forgotStep === 'email'
                  ? a.forgotEmailDesc
                  : `${a.forgotCodeDescPrefix} ${forgotEmail}.`}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl bg-red-50 dark:bg-red-950/60 px-4 py-3 text-sm text-red-900 dark:text-red-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-300" />
                <span>{error}</span>
              </div>
            )}

            {forgotSuccess && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{forgotSuccess}</span>
              </div>
            )}

            {forgotStep === 'email' ? (
              <form onSubmit={handleForgotSendCode} className="space-y-4">
                <div>
                  <label
                    htmlFor="forgot-email"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {a.yourEmailLabel}
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[50px] rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? a.sendingCode : a.sendResetCodeBtn}
                </button>
              </form>
            ) : (
              <form onSubmit={handleForgotResetSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="forgot-code"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {a.otpCodeLabel}
                  </label>
                  <input
                    id="forgot-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[50px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-center text-lg tracking-[0.35em] font-medium text-[#111111] dark:text-[#F5F5F5] focus:outline-none tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="forgot-new-pass"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {a.newPasswordLabel}
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="forgot-new-pass"
                      type={showForgotPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={forgotNewPassword}
                      onChange={(e) => setForgotNewPassword(e.target.value)}
                      placeholder={a.min8Chars}
                      className="w-full min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] pl-4 pr-12 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword((v) => !v)}
                      aria-label={showForgotPassword ? a.hidePasswordAria : a.showPasswordAria}
                      className="absolute right-2 w-10 h-10 rounded-full flex items-center justify-center text-neutral-500 dark:text-neutral-400 cursor-pointer"
                    >
                      {showForgotPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="forgot-confirm-pass"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {a.confirmNewPasswordLabel}
                  </label>
                  <input
                    id="forgot-confirm-pass"
                    type={showForgotPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    placeholder={a.reenterNewPassword}
                    className="w-full min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[50px] rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? a.updating : a.resetAndSignInBtn}
                </button>
              </form>
            )}

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setView('signin');
                }}
                className="text-sm text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
              >
                {a.backToSignIn}
              </button>
            </div>
          </div>
        )}

        {/* SIGN UP — MULTI-STEP (1 -> 2 -> 3 -> 4 OTP) */}
        {view === 'signup' && (
          <div className="space-y-6">
            {/* Step Progress Indicator */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                <span>
                  {a.stepPrefix} {signUpStep} / {totalSteps}
                </span>
                <span>{stepLabel}</span>
              </div>
              <div
                className={`grid gap-2 ${
                  totalSteps === 4 ? 'grid-cols-4' : 'grid-cols-3'
                }`}
              >
                {Array.from({ length: totalSteps }, (_, idx) => idx + 1).map((step) => (
                  <div
                    key={step}
                    className={`h-1 rounded-full transition-colors ${
                      step <= signUpStep
                        ? 'bg-[#111111] dark:bg-[#F5F5F5]'
                        : 'bg-[#EAEAEA] dark:bg-[#262626]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl bg-red-50 dark:bg-red-950/60 px-4 py-3 text-sm text-red-900 dark:text-red-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-300" />
                <span>{error}</span>
              </div>
            )}

            {/* STEP 1: Account Creation */}
            {signUpStep === 1 && (
              <form onSubmit={handleNextFromStep1} className="space-y-4">
                <div className="space-y-1.5 pb-1">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                    {a.createAccountTitle}
                  </h1>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    {a.step1Subtitle}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="last-name"
                      className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                    >
                      {a.lastNameLabel}
                    </label>
                    <input
                      id="last-name"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Alex"
                      className="w-full min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="first-name"
                      className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                    >
                      {a.firstNameLabel}
                    </label>
                    <input
                      id="first-name"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Minh"
                      className="w-full min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="signup-email"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {a.emailLabel}
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    required
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {a.passwordLabel}
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="signup-password"
                      type={showSignUpPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'clerk' ? 8 : 6}
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      placeholder={mode === 'clerk' ? a.min8Chars : a.min6Chars}
                      className="w-full min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] pl-4 pr-12 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPassword((v) => !v)}
                      aria-label={
                        showSignUpPassword ? a.hidePasswordAria : a.showPasswordAria
                      }
                      className="absolute right-2 w-10 h-10 rounded-full flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
                    >
                      {showSignUpPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="confirm-password"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {a.confirmPasswordLabel}
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'clerk' ? 8 : 6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={a.reenterPassword}
                      className="w-full min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] pl-4 pr-12 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={
                        showConfirmPassword ? a.hidePasswordAria : a.showPasswordAria
                      }
                      className="absolute right-2 w-10 h-10 rounded-full flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <label className="flex items-start gap-3 rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] p-4 cursor-pointer">
                    <input
                      id="signup-legal-consent"
                      type="checkbox"
                      checked={legalConsentAccepted}
                      onChange={(e) => {
                        setLegalConsentAccepted(e.target.checked);
                        if (e.target.checked) setError(null);
                      }}
                      className="mt-1 h-4 w-4 rounded accent-[#111111] dark:accent-[#F5F5F5] shrink-0 cursor-pointer"
                    />
                    <span className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                      {a.consentPrefix}{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setInlineLegalRoute('terms');
                        }}
                        className="font-medium text-[#111111] dark:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
                      >
                        {a.termsLink}
                      </button>{' '}
                      {a.andText}{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setInlineLegalRoute('privacy');
                        }}
                        className="font-medium text-[#111111] dark:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
                      >
                        {a.privacyLink}
                      </button>{' '}
                      {a.ofAndrenna} (v{CURRENT_TERMS_VERSION}).
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[50px] mt-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span>{submitting ? a.checking : a.continueBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="text-center text-sm text-neutral-500 dark:text-neutral-400 pt-2">
                  {a.alreadyHaveAccount}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setView('signin');
                    }}
                    className="font-medium text-[#111111] dark:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
                  >
                    {a.signInLink}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: Personal Info */}
            {signUpStep === 2 && (
              <form onSubmit={handleNextFromStep2} className="space-y-5">
                <div className="space-y-1.5">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                    {a.personalInfoTitle}
                  </h1>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    {a.step2Subtitle}
                  </p>
                </div>

                <div>
                  <span className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">
                    {a.birthDateLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={31}
                      required
                      value={birthDay}
                      onChange={(e) => setBirthDay(e.target.value)}
                      placeholder={a.dayPlaceholder}
                      aria-label={a.dayPlaceholder}
                      className="min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424] tabular-nums"
                    />
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={12}
                      required
                      value={birthMonth}
                      onChange={(e) => setBirthMonth(e.target.value)}
                      placeholder={a.monthPlaceholder}
                      aria-label={a.monthPlaceholder}
                      className="min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424] tabular-nums"
                    />
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1920}
                      max={new Date().getFullYear()}
                      required
                      value={birthYear}
                      onChange={(e) => setBirthYear(e.target.value)}
                      placeholder={a.yearPlaceholder}
                      aria-label={a.yearPlaceholder}
                      className="min-h-[48px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424] tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">
                    {a.genderLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {GENDER_OPTIONS.map((opt) => {
                      const active = gender === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setGender(opt.value)}
                          className={`min-h-[46px] px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-medium text-left flex items-center justify-between transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                              : 'bg-[#F5F5F5] text-neutral-700 hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:bg-[#262626]'
                          }`}
                        >
                          <span>{translateGender(opt.value, language)}</span>
                          {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSignUpStep(1);
                    }}
                    className="min-h-[48px] px-5 py-3 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-sm font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{a.backBtn}</span>
                  </button>

                  <button
                    type="submit"
                    className="flex-1 min-h-[48px] px-6 py-3 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{a.continueBtn}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Profile Setup */}
            {signUpStep === 3 && (
              <form onSubmit={handleCompleteStep3} className="space-y-5">
                <div className="space-y-1.5">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                    {a.profileSetupTitle}
                  </h1>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    {a.step3Subtitle}
                  </p>
                </div>

                {/* Live Cover + Avatar Preview Card */}
                <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] overflow-hidden pb-5">
                  <div className="h-32 w-full relative overflow-hidden bg-[#EAEAEA] dark:bg-[#222222]">
                    {uploadedCover ? (
                      <img
                        src={uploadedCover}
                        alt={a.coverPhotoLabel}
                        className="w-full h-full object-cover"
                        style={{ objectPosition: `center ${coverPosition}` }}
                      />
                    ) : (
                      <div
                        className="w-full h-full"
                        style={{ background: activePresetCover.css }}
                      />
                    )}
                  </div>

                  <div className="px-5 -mt-9 flex items-end justify-between gap-3">
                    <div className="w-18 h-18 rounded-full overflow-hidden bg-white dark:bg-[#161616] p-1 shrink-0">
                      {uploadedAvatar ? (
                        <img
                          src={uploadedAvatar}
                          alt={a.avatarLabel}
                          className="w-full h-full rounded-full object-cover transition-transform"
                          style={{ transform: `scale(${avatarScale})` }}
                        />
                      ) : (
                        <div
                          className="w-full h-full rounded-full flex items-center justify-center text-2xl font-display"
                          style={{
                            backgroundColor: activePresetAvatar.bg,
                            color: activePresetAvatar.fg,
                          }}
                        >
                          {activePresetAvatar.symbol}
                        </div>
                      )}
                    </div>

                    <div className="pb-1 text-right">
                      <div className="font-display font-semibold text-base text-[#111111] dark:text-[#F5F5F5]">
                        {firstName} {lastName}
                      </div>
                      <div className="text-xs text-neutral-400 dark:text-neutral-500">
                        {a.profilePreviewSub}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Avatar Controls */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {a.avatarLabel}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] underline underline-offset-4 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{a.uploadPhoto}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
                    {PRESET_AVATARS.map((av) => {
                      const active = !uploadedAvatar && selectedPresetAvatar === av.id;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => {
                            setUploadedAvatar('');
                            setSelectedPresetAvatar(av.id);
                          }}
                          className={`w-11 h-11 rounded-full flex items-center justify-center text-base transition-transform cursor-pointer ${
                            active
                              ? 'ring-2 ring-[#111111] dark:ring-[#F5F5F5] ring-offset-2 dark:ring-offset-[#0B0B0B]'
                              : ''
                          }`}
                          style={{ backgroundColor: av.bg, color: av.fg }}
                          aria-label={av.label}
                        >
                          {av.symbol}
                        </button>
                      );
                    })}
                  </div>

                  {uploadedAvatar && (
                    <div className="flex items-center gap-3 pt-1">
                      <span className="text-xs text-neutral-400 dark:text-neutral-500 whitespace-nowrap">
                        {a.zoomAvatar}
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={1.4}
                        step={0.05}
                        value={avatarScale}
                        onChange={(e) => setAvatarScale(Number(e.target.value))}
                        className="w-full accent-[#111111] dark:accent-[#F5F5F5]"
                      />
                    </div>
                  )}
                </div>

                {/* Cover Photo Controls */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {a.coverPhotoLabel}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] underline underline-offset-4 cursor-pointer">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{a.uploadCover}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {PRESET_COVERS.map((cv) => {
                      const active = !uploadedCover && selectedPresetCover === cv.id;
                      return (
                        <button
                          key={cv.id}
                          type="button"
                          onClick={() => {
                            setUploadedCover('');
                            setSelectedPresetCover(cv.id);
                          }}
                          className={`h-11 rounded-2xl text-[11px] font-medium transition-all cursor-pointer ${
                            active
                              ? 'ring-2 ring-[#111111] dark:ring-[#F5F5F5] ring-offset-2 dark:ring-offset-[#0B0B0B]'
                              : ''
                          }`}
                          style={{ background: cv.css }}
                        >
                          <span className="px-2 py-0.5 rounded-full bg-white/85 text-[#111111]">
                            {translatePresetCover(cv.id, cv.label, language)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {uploadedCover && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-xs text-neutral-400 dark:text-neutral-500">
                        {a.alignPosition}
                      </span>
                      {(
                        [
                          { id: 'top', label: a.posTop },
                          { id: 'center', label: a.posCenter },
                          { id: 'bottom', label: a.posBottom },
                        ] as const
                      ).map((pos) => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() => setCoverPosition(pos.id)}
                          className={`px-3 py-1 rounded-full text-xs cursor-pointer ${
                            coverPosition === pos.id
                              ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                              : 'bg-[#F4F4F4] text-neutral-600 dark:bg-[#1C1C1C] dark:text-neutral-300'
                          }`}
                        >
                          {pos.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Clerk Bot Protection CAPTCHA slot */}
                <div id="clerk-captcha" />

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSignUpStep(2);
                    }}
                    className="min-h-[48px] px-5 py-3 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-sm font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{a.backBtn}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 min-h-[48px] px-6 py-3 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <span>
                      {submitting
                        ? a.sendingVerifyCode
                        : mode === 'clerk'
                          ? a.continueEmailOtp
                          : a.finishAndEnter}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 4: Email OTP Verification (Clerk) */}
            {signUpStep === 4 && mode === 'clerk' && (
              <form onSubmit={handleVerifySignUpOtp} className="space-y-5">
                <div className="space-y-2">
                  <div className="w-11 h-11 rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] flex items-center justify-center">
                    <MailCheck className="w-5 h-5 text-[#111111] dark:text-[#F5F5F5]" />
                  </div>
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                    {a.verifyEmailTitle}
                  </h1>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {a.otpSentPrefix}{' '}
                    <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                      {signUpEmail}
                    </span>
                    . {a.otpSentSuffix}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="signup-otp"
                    className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                  >
                    {a.otpCodeLabel}
                  </label>
                  <input
                    id="signup-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="w-full min-h-[54px] rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-4 py-3 text-center text-xl tracking-[0.4em] font-medium text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424] tabular-nums"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || otpCode.trim().length < 6}
                  className="w-full min-h-[50px] rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span>{submitting ? a.confirming : a.confirmAndEnter}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="flex items-center justify-between gap-3 text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSignUpStep(1);
                    }}
                    className="text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
                  >
                    {a.changeEmail}
                  </button>

                  <button
                    type="button"
                    disabled={submitting || resendCooldown > 0}
                    onClick={handleResendSignUpOtp}
                    className="inline-flex items-center gap-1.5 font-medium text-[#111111] dark:text-[#F5F5F5] disabled:text-neutral-400 dark:disabled:text-neutral-600 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {resendCooldown > 0
                        ? `${a.resendAfterPrefix} (${resendCooldown}s)`
                        : a.resendOtp}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      <div className="w-full max-w-5xl mx-auto">
        <MinimalFooter onOpenInfo={setInlineLegalRoute} compact />
      </div>

      {inlineLegalRoute && (
        <LegalCenterView
          activeRoute={inlineLegalRoute}
          onSelectRoute={setInlineLegalRoute}
          onClose={() => setInlineLegalRoute(null)}
          embeddedInModal
        />
      )}
    </div>
  );
};

const ClerkAuthGateWrapper: React.FC<{
  initialView: 'signin' | 'signup';
  backButtonLabel?: string;
  onBackToLanding: () => void;
  onLocalAuthenticated: (profile: Profile) => void;
}> = ({ initialView, backButtonLabel, onBackToLanding, onLocalAuthenticated }) => {
  const clerkSignIn = useSignIn();
  const clerkSignUp = useSignUp();

  return (
    <AuthGateInner
      mode="clerk"
      initialView={initialView}
      backButtonLabel={backButtonLabel}
      onBackToLanding={onBackToLanding}
      onLocalAuthenticated={onLocalAuthenticated}
      clerkSignIn={clerkSignIn}
      clerkSignUp={clerkSignUp}
    />
  );
};

export const AuthGate: React.FC<AuthGateProps> = ({
  clerkEnabled,
  initialView = 'signup',
  backButtonLabel,
  onBackToLanding,
  onLocalAuthenticated,
}) => {
  if (clerkEnabled) {
    return (
      <ClerkAuthGateWrapper
        initialView={initialView}
        backButtonLabel={backButtonLabel}
        onBackToLanding={onBackToLanding}
        onLocalAuthenticated={onLocalAuthenticated}
      />
    );
  }

  return (
    <AuthGateInner
      mode="local"
      initialView={initialView}
      backButtonLabel={backButtonLabel}
      onBackToLanding={onBackToLanding}
      onLocalAuthenticated={onLocalAuthenticated}
    />
  );
};
