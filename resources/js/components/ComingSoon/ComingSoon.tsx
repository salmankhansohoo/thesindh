import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { getTranslation } from '@/utils/translation';
import ChatWidget from '@/components/Chat/ChatWidget';
import AnimatedBackground from '@/components/ui/animated-background';
interface ComingSoonProps {
  title?: string;
  message?: string;
  launchDate?: string;
  showCountdown?: boolean;
  showEmailForm?: boolean;
  languages?: Array<{
    code: string;
    name: string;
    native_name?: string;
    direction?: 'ltr' | 'rtl';
  }>;
  currentLanguage?: {
    code: string;
    direction?: 'ltr' | 'rtl';
  } | null;
  translationsMap?: Record<string, any>;
  chatEnabled?: boolean;
  passwordRequired?: boolean;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}


// Countdown timer component
const CountdownTimer: React.FC<{ targetDate: Date; labels?: { days: string; hours: string; minutes: string; seconds: string; } }> = ({ targetDate, labels }) => {
  const calculateTimeLeft = useCallback((): TimeLeft => {
    const difference = +targetDate - +new Date();

    if (difference > 0) {
      return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    }
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }, [targetDate]);

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calculateTimeLeft());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, [calculateTimeLeft]);

  const timeUnits = [
    { value: timeLeft.days, label: labels?.days || 'Days' },
    { value: timeLeft.hours, label: labels?.hours || 'Hours' },
    { value: timeLeft.minutes, label: labels?.minutes || 'Minutes' },
    { value: timeLeft.seconds, label: labels?.seconds || 'Seconds' },
  ];

  return (
    <div className="countdown-container">
      {timeUnits.map((unit, index) => (
        <div key={unit.label} className="countdown-unit">
          <div className="countdown-value">
            {String(unit.value).padStart(2, '0')}
          </div>
          <div className="countdown-label">{unit.label}</div>
          {index < timeUnits.length - 1 && (
            <div className="countdown-separator">:</div>
          )}
        </div>
      ))}
    </div>
  );
};

// Main ComingSoon component
const ComingSoon: React.FC<ComingSoonProps> = ({
  title = 'Coming Soon',
  message = 'We\'re working hard to bring you something amazing. Stay tuned!',
  launchDate,
  showCountdown = true,
  showEmailForm = false,
  languages = [],
  currentLanguage,
  translationsMap = {},
  chatEnabled = false,
  passwordRequired = false,
}) => {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Password protection state
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [password, setPassword] = useState('');
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setPasswordError('');
    setPasswordLoading(true);
    try {
      const csrfMeta = document.querySelector('meta[name="csrf-token"]');
      const csrfToken = csrfMeta ? csrfMeta.getAttribute('content') : '';
      const res = await fetch('/coming-soon/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': csrfToken || '',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        setPasswordSuccess(true);
        setTimeout(() => window.location.reload(), 600);
      } else {
        const data = await res.json();
        setPasswordError(data.message || 'Incorrect password. Please try again.');
      }
    } catch {
      setPasswordError('Something went wrong. Please try again.');
    } finally {
      setPasswordLoading(false);
    }
  };

  // Calculate target date only once to prevent timer from resetting on re-renders
  const targetDate = useMemo(() => {
    console.log('launchDate received:', launchDate);
    if (launchDate) {
      const parsed = new Date(launchDate);
      console.log('Parsed targetDate:', parsed);
      console.log('Current date:', new Date());
      console.log('Time difference (ms):', parsed.getTime() - new Date().getTime());
      console.log('Time difference (days):', (parsed.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
      if (isNaN(parsed.getTime())) {
        console.error('Invalid date parsed from launchDate:', launchDate);
        // Fall back to default
        return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      }
      return parsed;
    }
    // If no launch date provided, default to 30 days from initial render
    // This ensures the date is fixed and doesn't change on re-renders
    console.log('No launchDate provided, using default 30 days');
    return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  }, [launchDate]);
  const [activeLangCode, setActiveLangCode] = useState<string>(currentLanguage?.code || languages[0]?.code || 'en');
  const activeLang =
    languages.find((l) => l.code === activeLangCode) ||
    currentLanguage ||
    languages[0] ||
    null;
  const isRtl = (activeLang?.direction ?? 'ltr') === 'rtl';
  const containerDir = isRtl ? 'rtl' : 'ltr';

  const [activeTranslations, setActiveTranslations] = useState<Record<string, any>>(
    translationsMap[activeLangCode] || (window as any).__comingSoonTranslations || {}
  );
  const [isLangOpen, setIsLangOpen] = useState<boolean>(false);

  // Translation lookup helper with fallbacks to provided strings
  const t = (key: string, fallback: string) => {
    return getTranslation(activeTranslations, key, fallback);
  };
  const resolvedTitle = t('coming_soon.title', title || 'Coming Soon');
  const resolvedMessage = t('coming_soon.message', message || "We're working hard to bring you something amazing. Stay tuned!");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsSubscribed(true);
    setIsLoading(false);
  };


  return (
    <div className="coming-soon-container" dir={containerDir}>
      {/* Animated Background Component */}
      <AnimatedBackground />

      {/* Main Content */}
      <div className="content-wrapper">
        {/* Glass Card */}
        <div className="glass-card">
          {/* Animated Badge */}
          <div className="status-badge">
            <span className="badge-dot" />
            <span>{t('coming_soon.status_badge', 'Under Construction')}</span>
          </div>

          {/* Title with gradient */}
          <h1 className="main-title">{resolvedTitle}</h1>

          {/* Subtitle/Message */}
          <p className="subtitle">{resolvedMessage}</p>

          {/* Countdown Timer */}
          {showCountdown && <CountdownTimer targetDate={targetDate} labels={{
            days: t('coming_soon.countdown.days', 'Days'),
            hours: t('coming_soon.countdown.hours', 'Hours'),
            minutes: t('coming_soon.countdown.minutes', 'Minutes'),
            seconds: t('coming_soon.countdown.seconds', 'Seconds'),
          }} />}

          {/* Email Form */}
          {showEmailForm && !isSubscribed && (
            <form onSubmit={handleSubscribe} className="email-form">
              <div className="input-wrapper">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('coming_soon.email_placeholder', 'Enter your email')}
                  className="email-input"
                  required
                />
                <button
                  type="submit"
                  className="subscribe-btn"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="loading-dots">
                      <span>.</span><span>.</span><span>.</span>
                    </span>
                  ) : (
                    t('coming_soon.email_submit', 'Notify Me')
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Success Message */}
          {isSubscribed && (
            <div className="success-message">
              <svg className="check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <polyline points="20,6 9,17 4,12" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{t('coming_soon.email_success', "You're on the list! We'll notify you when we launch.")}</span>
            </div>
          )}

          {/* Loading Animation */}
          <div className="loading-indicator">
            <div className="bounce-dot" style={{ animationDelay: '0s' }} />
            <div className="bounce-dot" style={{ animationDelay: '0.15s' }} />
            <div className="bounce-dot" style={{ animationDelay: '0.3s' }} />
          </div>

          {/* Password Protection */}
          {passwordRequired && !passwordSuccess && (
            <div className="password-section">
              {!showPasswordForm ? (
                <button
                  type="button"
                  className="enter-website-btn"
                  onClick={() => setShowPasswordForm(true)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginInlineEnd: '8px' }}>
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                  Enter Website
                </button>
              ) : (
                <form onSubmit={handlePasswordSubmit} className="password-form">
                  <div className="password-input-row">
                    <div className="password-input-wrapper">
                      <input
                        type={showPasswordText ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); setPasswordError(''); }}
                        placeholder="Enter password…"
                        className="email-input"
                        autoFocus
                        disabled={passwordLoading}
                      />
                      <button
                        type="button"
                        className="password-visibility-btn"
                        onClick={() => setShowPasswordText((v) => !v)}
                        tabIndex={-1}
                        aria-label={showPasswordText ? 'Hide password' : 'Show password'}
                      >
                        {showPasswordText ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        )}
                      </button>
                    </div>
                    <button type="submit" className="subscribe-btn" disabled={passwordLoading}>
                      {passwordLoading ? '…' : 'Unlock'}
                    </button>
                  </div>
                  {passwordError && (
                    <p className="password-error">{passwordError}</p>
                  )}
                  <button
                    type="button"
                    className="password-back-btn"
                    onClick={() => { setShowPasswordForm(false); setPasswordError(''); setPassword(''); }}
                  >
                    ← Back
                  </button>
                </form>
              )}
            </div>
          )}

          {passwordSuccess && (
            <div className="success-message">
              <svg className="check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <polyline points="20,6 9,17 4,12" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Access granted! Redirecting…</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="footer-text">
          <span>{t('coming_soon.footer_text', 'Crafting something special')}</span>
          <span className="sparkle">✨</span>
        </div>

        {/* Language switcher (modern pill + hoverable dropdown, mirrors RTL positioning) */}
        {languages.length > 0 && (
          <div
            className="language-switcher"
            style={{ left: isRtl ? 'auto' : '16px', right: isRtl ? '16px' : 'auto' }}
            onMouseEnter={() => setIsLangOpen(true)}
            onMouseLeave={() => setIsLangOpen(false)}
          >
            <button
              type="button"
              className="language-pill"
              dir={isRtl ? 'rtl' : 'ltr'}
              aria-haspopup="listbox"
              aria-expanded={isLangOpen}
              onClick={() => setIsLangOpen((prev) => !prev)}
            >
              <span className="language-flag">
                {(activeLang?.code || 'en').toUpperCase()}
              </span>
              <span className="language-name">
                {(activeLang as any)?.native_name || (activeLang as any)?.name || t('coming_soon.language_label', 'Language')}
              </span>
              <span className="language-chevron" aria-hidden="true">
                <svg
                  className={`chevron-icon ${isLangOpen ? 'chevron-open' : ''}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </span>
            </button>

            {isLangOpen && (
              <div
                className="language-menu"
                role="listbox"
                aria-label={t('coming_soon.language_label', 'Language')}
                dir={isRtl ? 'rtl' : 'ltr'}
              >
                {languages.map((lang) => {
                  const isActive = lang.code === activeLangCode;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      className={`language-item ${isActive ? 'language-item-active' : ''}`}
                      onClick={async () => {
                        const code = lang.code;
                        setActiveLangCode(code);
                        const nextTranslations = translationsMap[code] || {};
                        setActiveTranslations(nextTranslations);
                        (window as any).__comingSoonTranslations = nextTranslations;
                        setIsLangOpen(false);

                        // Persist language choice server-side without forcing reload
                        try {
                          await fetch(`${window.location.pathname}?lang=${code}`, {
                            method: 'GET',
                            headers: {
                              'X-Requested-With': 'XMLHttpRequest',
                              'Accept': 'application/json',
                            },
                          });
                        } catch (error) {
                          console.error('Failed to persist language on server:', error);
                        }
                      }}
                    >
                      <span className="language-item-code">
                        {lang.code.toUpperCase()}
                      </span>
                      <span className="language-item-name">
                        {lang.native_name || lang.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Chat widget inside React (position adjusted via RTL overrides in styles) */}
        {chatEnabled && (
          <div className="chat-widget-wrapper">
            <ChatWidget frontendTranslations={activeTranslations} />
          </div>
        )}
      </div>

      {/* Inline Styles */}
      <style>{`
              .coming-soon-container {
                min-height: 100vh;
                width: 100%;
                display: flex;
                align-items: center;
                justify-content: center;
                position: relative;
                overflow: hidden;
                background: linear-gradient(135deg, #450a0a 0%, #1e1b4b 100%); /* Deep Red to Deep Blue (Ajrak inspired) */
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              }



              /* Content */
              .content-wrapper {
                position: relative;
                z-index: 10;
                display: flex;
                flex-direction: column;
                align-items: center;
                padding: 24px;
                width: 100%;
                max-width: 600px;
              }

              /* Glass Card */
              .glass-card {
                width: 100%;
                padding: 40px 32px;
                background: rgba(30, 41, 59, 0.7);
                backdrop-filter: blur(24px);
                -webkit-backdrop-filter: blur(24px);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 24px;
                box-shadow: 
                  0 25px 50px -12px rgba(0, 0, 0, 0.5),
                  inset 0 1px 0 rgba(255, 255, 255, 0.1);
                text-align: center;
                animation: slideUp 0.8s ease-out;
              }

              @keyframes slideUp {
                from {
                  opacity: 0;
                  transform: translateY(40px);
                }
                to {
                  opacity: 1;
                  transform: translateY(0);
                }
              }

              /* Badge */
              .status-badge {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                padding: 8px 16px;
                background: rgba(139, 0, 0, 0.2); /* Red tint */
                border: 1px solid rgba(139, 0, 0, 0.4);
                border-radius: 9999px;
                color: #fca5a5; /* Light red */
                font-size: 13px;
                font-weight: 500;
                letter-spacing: 0.5px;
                animation: pulse-badge 2s infinite ease-in-out;
              }

              .badge-dot {
                width: 8px;
                height: 8px;
                background: #f87171; /* Red-400 */
                border-radius: 50%;
                animation: pulse-dot 1.5s infinite ease-in-out;
              }

              @keyframes pulse-badge {
                0%, 100% {
                  box-shadow: 0 0 0 0 rgba(139, 0, 0, 0.4);
                }
                50% {
                  box-shadow: 0 0 0 10px rgba(139, 0, 0, 0);
                }
              }

              @keyframes pulse-dot {
                0%, 100% {
                  opacity: 1;
                  transform: scale(1);
                }
                50% {
                  opacity: 0.7;
                  transform: scale(1.2);
                }
              }

              /* Title */
              .main-title {
                margin: 24px 0 16px;
                font-size: clamp(2rem, 5vw, 3rem);
                font-weight: 700;
                background: linear-gradient(135deg, #f8fafc 0%, #fca5a5 50%, #f87171 100%);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                background-clip: text;
                line-height: 1.2;
              }

              /* Subtitle */
              .subtitle {
                margin: 0 0 32px;
                color: #94a3b8;
                font-size: 16px;
                line-height: 1.7;
                max-width: 420px;
                margin-left: auto;
                margin-right: auto;
              }

              /* Countdown */
              .countdown-container {
                display: flex;
                justify-content: center;
                gap: 16px;
                margin-bottom: 32px;
                flex-wrap: wrap;
              }

              .countdown-unit {
                display: flex;
                flex-direction: column;
                align-items: center;
                position: relative;
              }

              .countdown-value {
                width: 70px;
                height: 70px;
                display: flex;
                align-items: center;
                justify-content: center;
                background: rgba(30, 58, 138, 0.2); /* Blue tint */
                border: 1px solid rgba(30, 58, 138, 0.4);
                border-radius: 16px;
                font-size: 28px;
                font-weight: 700;
                color: #f8fafc;
                font-variant-numeric: tabular-nums;
              }

              .countdown-label {
                margin-top: 8px;
                font-size: 12px;
                color: #64748b;
                text-transform: uppercase;
                letter-spacing: 1px;
              }

              .countdown-separator {
                position: absolute;
                right: -12px;
                top: 20px;
                color: #60a5fa; /* Blue-400 */
                font-size: 24px;
                font-weight: bold;
                animation: blink 1s infinite;
              }

              @keyframes blink {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.3; }
              }

              /* Fix countdown separator position in RTL */
              ${isRtl ? `
              .countdown-separator {
                right: auto;
                left: -12px;
              }
              ` : ''}

              /* Email Form */
              .email-form {
                margin-bottom: 24px;
              }

              .input-wrapper {
                display: flex;
                gap: 12px;
                padding: 6px;
                background: rgba(15, 23, 42, 0.6);
                border: 1px solid rgba(139, 0, 0, 0.3); /* Red border */
                border-radius: 16px;
              }

              .email-input {
                flex: 1;
                padding: 14px 18px;
                background: transparent;
                border: none;
                color: #f8fafc;
                font-size: 15px;
                outline: none;
              }

              .email-input::placeholder {
                color: #64748b;
              }

              .subscribe-btn {
                padding: 14px 28px;
                background: linear-gradient(135deg, #991b1b 0%, #7f1d1d 100%); /* Red gradient */
                border: none;
                border-radius: 12px;
                color: white;
                font-size: 15px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.3s ease;
                white-space: nowrap;
              }

              .subscribe-btn:hover:not(:disabled) {
                transform: translateY(-2px);
                box-shadow: 0 10px 25px -5px rgba(139, 0, 0, 0.5);
              }

              .subscribe-btn:disabled {
                opacity: 0.7;
                cursor: not-allowed;
              }

              /* Success Message */
              .success-message {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
                padding: 16px;
                background: rgba(34, 197, 94, 0.1);
                border: 1px solid rgba(34, 197, 94, 0.3);
                border-radius: 12px;
                color: #4ade80;
                font-size: 14px;
                margin-bottom: 24px;
                animation: slideUp 0.5s ease-out;
              }

              .check-icon {
                width: 20px;
                height: 20px;
              }

              /* Loading Dots */
              .loading-indicator {
                display: flex;
                justify-content: center;
                gap: 8px;
                margin-top: 8px;
              }

              /* Password Section */
              .password-section {
                margin-top: 24px;
              }

              .enter-website-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                padding: 14px 32px;
                background: linear-gradient(135deg, #1e3a8a 0%, #1e1b4b 100%);
                border: 1px solid rgba(99, 102, 241, 0.5);
                border-radius: 14px;
                color: #e0e7ff;
                font-size: 15px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.3s ease;
                letter-spacing: 0.3px;
              }

              .enter-website-btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 10px 30px -8px rgba(99, 102, 241, 0.6);
                border-color: rgba(129, 140, 248, 0.8);
              }

              .password-form {
                display: flex;
                flex-direction: column;
                gap: 10px;
              }

              .password-input-row {
                display: flex;
                gap: 12px;
                padding: 6px;
                background: rgba(15, 23, 42, 0.6);
                border: 1px solid rgba(99, 102, 241, 0.3);
                border-radius: 16px;
              }

              .password-input-wrapper {
                flex: 1;
                position: relative;
                display: flex;
                align-items: center;
              }

              .password-input-wrapper .email-input {
                padding-inline-end: 44px;
                width: 100%;
              }

              .password-visibility-btn {
                position: absolute;
                inset-inline-end: 10px;
                background: none;
                border: none;
                color: #64748b;
                cursor: pointer;
                padding: 4px;
                display: flex;
                align-items: center;
              }

              .password-visibility-btn:hover {
                color: #94a3b8;
              }

              .password-error {
                color: #f87171;
                font-size: 13px;
                text-align: center;
                margin: 0;
              }

              .password-back-btn {
                background: none;
                border: none;
                color: #64748b;
                font-size: 13px;
                cursor: pointer;
                padding: 4px 0;
                text-align: start;
              }

              .password-back-btn:hover {
                color: #94a3b8;
              }

              .bounce-dot {
                width: 10px;
                height: 10px;
                background: rgba(139, 0, 0, 0.6);
                border-radius: 50%;
                animation: bounce 1.4s infinite ease-in-out;
              }

              @keyframes bounce {
                0%, 80%, 100% {
                  transform: translateY(0);
                  opacity: 0.5;
                }
                40% {
                  transform: translateY(-12px);
                  opacity: 1;
                }
              }

              .loading-dots span {
                animation: dots 1.4s infinite;
              }

              .loading-dots span:nth-child(2) {
                animation-delay: 0.2s;
              }

              .loading-dots span:nth-child(3) {
                animation-delay: 0.4s;
              }

              @keyframes dots {
                0%, 100% { opacity: 0; }
                50% { opacity: 1; }
              }

              /* Footer */
              .footer-text {
                margin-top: 32px;
                color: #64748b;
                font-size: 14px;
                display: flex;
                align-items: center;
                gap: 8px;
              }

              .sparkle {
                animation: sparkle 2s infinite ease-in-out;
              }

              /* RTL overrides for chat widget positioning */
              ${isRtl ? `
              .chat-en .fixed.bottom-6.right-6 {
                right: auto !important;
                left: 1.5rem !important;
              }
              .chat-en .fixed.bottom-24.right-6 {
                right: auto !important;
                left: 1.5rem !important;
              }
              ` : ''}

        .language-switcher {
          position: fixed;
          bottom: 16px;
          z-index: 9999;
          display: flex;
          flex-direction: column;
          gap: 6px;
          color: #e2e8f0;
        }

        .language-pill {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 14px;
          border-radius: 9999px;
          background: rgba(15, 23, 42, 0.9);
          border: 1px solid rgba(148, 163, 184, 0.4);
          box-shadow: 0 10px 25px -10px rgba(0,0,0,0.7);
          backdrop-filter: blur(12px);
          cursor: pointer;
          font-size: 13px;
        }

        .language-flag {
          padding: 4px 8px;
          border-radius: 9999px;
          background: rgba(30, 64, 175, 0.4);
          font-weight: 600;
          letter-spacing: 0.5px;
        }

        .language-name {
          white-space: nowrap;
          max-width: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .language-chevron .chevron-icon {
          width: 16px;
          height: 16px;
          opacity: 0.8;
          transition: transform 0.15s ease-out;
        }

        .language-chevron .chevron-icon.chevron-open {
          transform: rotate(180deg);
        }

        .language-pill:hover {
          border-color: rgba(129, 140, 248, 0.9);
          box-shadow: 0 15px 35px -12px rgba(129, 140, 248, 0.7);
        }

        .language-menu {
          position: absolute;
          bottom: 44px;
          inset-inline-start: 0;
          min-width: 180px;
          background: rgba(15,23,42,0.97);
          border-radius: 16px;
          border: 1px solid rgba(148, 163, 184, 0.5);
          box-shadow: 0 18px 45px -18px rgba(15, 23, 42, 0.9);
          padding: 6px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          backdrop-filter: blur(18px);
          z-index: 10000;
        }

        .language-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 10px;
          border-radius: 9999px;
          background: transparent;
          border: none;
          color: #e2e8f0;
          font-size: 12px;
          cursor: pointer;
          text-align: start;
        }

        .language-item:hover {
          background: rgba(148, 163, 184, 0.18);
        }

        .language-item-active {
          background: rgba(79, 70, 229, 0.32);
        }

        .language-item-code {
          font-weight: 600;
          opacity: 0.9;
          min-width: 38px;
        }

        .language-item-name {
          flex: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

              @keyframes sparkle {
                0%, 100% {
                  transform: scale(1) rotate(0deg);
                  opacity: 1;
                }
                50% {
                  transform: scale(1.2) rotate(15deg);
                  opacity: 0.8;
                }
              }

              /* Responsive */
              @media (max-width: 640px) {
                .glass-card {
                  padding: 32px 20px;
                }

                .countdown-value {
                  width: 60px;
                  height: 60px;
                  font-size: 22px;
                }

                .countdown-separator {
                  display: none;
                }

                .input-wrapper {
                  flex-direction: column;
                }

                .subscribe-btn {
                  width: 100%;
                }
              }
            `}</style>
    </div>
  );
};

export default ComingSoon;
