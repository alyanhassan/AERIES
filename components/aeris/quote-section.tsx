import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type RefObject,
} from "react";
import gsap from "gsap";
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, Minus, Plus, Plane } from "lucide-react";
import { RevealText } from "@/components/motion/reveal-text";
import { Magnetic } from "@/components/motion/magnetic";
import {
  AIRPORTS,
  LUGGAGE_MAX,
  LUGGAGE_MIN,
  PASSENGERS_MAX,
  PASSENGERS_MIN,
  clampInteger,
  filterAirports,
  findAirport,
  formatAirportDisplay,
  getDateBounds,
  normalizeEmail,
  sanitizeIntegerString,
  sanitizeNameInput,
  sanitizePhoneInput,
  toLocalDateString,
  validateEmail,
  validateLuggage,
  validateName,
  validatePassengers,
  validatePhone,
  validateRoute,
  validateSchedule,
} from "@/lib/validation";

function SplitFlapCode({ code }: { code: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prevRef = useRef(code);

  useEffect(() => {
    if (prevRef.current === code || !ref.current) return;
    prevRef.current = code;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    gsap.fromTo(
      ref.current,
      { rotateX: -85, opacity: 0.3, transformPerspective: 400 },
      { rotateX: 0, opacity: 1, transformPerspective: 400, duration: 0.42, ease: "back.out(1.6)" },
    );
  }, [code]);

  return (
    <span
      ref={ref}
      className="inline-block font-semibold tracking-[0.06em] tabular-nums will-change-transform"
    >
      {code}
    </span>
  );
}

function FloatingInput({
  id,
  label,
  type = "text",
  inputMode,
  autoComplete,
  value,
  onChange,
  onPaste,
  onFocus,
  onBlur,
  min,
  max,
  error,
  errorId,
  isValid = false,
  inputRef,
  shakeKey = 0,
  placeholder = " ",
}: {
  id: string;
  label: string;
  type?: string;
  inputMode?: "text" | "email" | "tel" | "numeric";
  autoComplete?: string;
  value: string;
  onChange: (val: string) => void;
  onPaste?: (e: ClipboardEvent<HTMLInputElement>) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  min?: string;
  max?: string;
  error?: string | null;
  errorId?: string;
  isValid?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  shakeKey?: number;
  placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const raised = focused || value.length > 0 || type === "date" || type === "time";
  const hasError = Boolean(error);

  useEffect(() => {
    if (!shakeKey || !wrapRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    gsap.fromTo(
      wrapRef.current,
      { x: 0 },
      {
        x: 0,
        duration: 0.35,
        ease: "power2.out",
        keyframes: [{ x: -5 }, { x: 5 }, { x: -3 }, { x: 3 }, { x: 0 }],
      },
    );
  }, [shakeKey]);

  return (
    <div ref={wrapRef} className="relative pt-5">
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          value={value}
          min={min}
          max={max}
          placeholder={placeholder}
          aria-invalid={hasError ? true : undefined}
          aria-describedby={hasError && errorId ? errorId : undefined}
          onChange={(e) => onChange(e.target.value)}
          onPaste={onPaste}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          className={`peer w-full border-b bg-transparent pb-2.5 pt-1 pr-6 text-sm text-ivory placeholder-transparent focus:outline-none ${
            hasError ? "border-coral/80" : "border-ivory/25"
          }`}
        />
        {isValid && !hasError ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-gold"
          >
            <Check className="h-3.5 w-3.5" />
          </span>
        ) : null}
        {/* Underline drawing on focus or error */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 h-[2px] w-full origin-left transition-transform duration-300 ${
            hasError ? "bg-coral scale-x-100" : focused ? "bg-gold scale-x-100" : "bg-gold scale-x-0"
          }`}
        />
      </div>
      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-0 transition-all duration-200 ${
          raised
            ? `top-0 text-[10px] font-medium tracking-[0.16em] uppercase ${
                hasError ? "text-coral" : "text-gold"
              }`
            : "top-6 text-sm text-ivory/55"
        }`}
      >
        {label}
      </label>
      {hasError && errorId ? (
        <p id={errorId} role="alert" aria-live="polite" className="mt-1.5 text-[11px] font-medium text-coral">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface QuoteSectionProps {
  preselectedJet?: string;
  preselectedDestination?: string;
}

type FieldKey =
  | "from"
  | "to"
  | "date"
  | "time"
  | "passengers"
  | "luggage"
  | "name"
  | "email"
  | "phone";

const INITIAL_TOUCHED: Record<FieldKey, boolean> = {
  from: false,
  to: false,
  date: false,
  time: false,
  passengers: false,
  luggage: false,
  name: false,
  email: false,
  phone: false,
};

const STEP_LABELS = ["Route", "Schedule", "Cabin", "Contact"];

export function QuoteSection({
  preselectedJet,
  preselectedDestination,
}: QuoteSectionProps) {
  const [step, setStep] = useState(0);
  const [from, setFrom] = useState("Karachi (KHI)");
  const [to, setTo] = useState("Dubai (DXB)");
  const [fromOpen, setFromOpen] = useState(false);
  const [toOpen, setToOpen] = useState(false);

  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 10);
    return toLocalDateString(d);
  });
  const [time, setTime] = useState("09:30");

  const [passengersRaw, setPassengersRaw] = useState("4");
  const [luggageRaw, setLuggageRaw] = useState("4");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [touched, setTouched] = useState<Record<FieldKey, boolean>>(INITIAL_TOUCHED);
  const [shakeTick, setShakeTick] = useState<Record<FieldKey, number>>({
    from: 0,
    to: 0,
    date: 0,
    time: 0,
    passengers: 0,
    luggage: 0,
    name: 0,
    email: 0,
    phone: 0,
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const stepWrapRef = useRef<HTMLDivElement>(null);
  const formCardRef = useRef<HTMLDivElement>(null);
  const stampRef = useRef<HTMLDivElement>(null);
  const passPlaneRef = useRef<SVGGElement>(null);
  const exitPlaneRef = useRef<SVGGElement>(null);
  const exitTrailRef = useRef<SVGLineElement>(null);
  const paxBounceRef = useRef<HTMLDivElement>(null);
  const lugBounceRef = useRef<HTMLDivElement>(null);

  const fromInputRef = useRef<HTMLInputElement>(null);
  const toInputRef = useRef<HTMLInputElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const timeInputRef = useRef<HTMLInputElement>(null);
  const passengersInputRef = useRef<HTMLInputElement>(null);
  const luggageInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (preselectedDestination) {
      const match = AIRPORTS.find(
        (a) => a.city.toLowerCase() === preselectedDestination.toLowerCase(),
      );
      setTo(match ? formatAirportDisplay(match) : preselectedDestination);
      setTouched((prev) => ({ ...prev, to: true }));
      setSubmitted(false);
      setStep(0);
    }
  }, [preselectedDestination]);

  // Validation across all steps
  const routeValidation = useMemo(() => validateRoute(from, to), [from, to]);
  const { minDate, maxDate } = getDateBounds();
  const scheduleValidation = useMemo(() => validateSchedule(date, time), [date, time]);

  const passengersError = useMemo(() => validatePassengers(passengersRaw), [passengersRaw]);
  const luggageError = useMemo(() => validateLuggage(luggageRaw), [luggageRaw]);
  const cabinValid = !passengersError && !luggageError;

  const nameError = useMemo(() => validateName(name), [name]);
  const emailError = useMemo(() => validateEmail(email), [email]);
  const phoneError = useMemo(() => validatePhone(phone), [phone]);
  const contactValid = !nameError && !emailError && !phoneError;

  const currentStepValid =
    step === 0
      ? routeValidation.valid
      : step === 1
        ? scheduleValidation.valid
        : step === 2
          ? cabinValid
          : contactValid;

  const allStepsValid =
    routeValidation.valid && scheduleValidation.valid && cabinValid && contactValid;

  const displayPassengers = useMemo(() => {
    const n = Number.parseInt(passengersRaw, 10);
    return Number.isNaN(n) ? PASSENGERS_MIN : clampInteger(n, PASSENGERS_MIN, PASSENGERS_MAX);
  }, [passengersRaw]);

  const displayLuggage = useMemo(() => {
    const n = Number.parseInt(luggageRaw, 10);
    return Number.isNaN(n) ? LUGGAGE_MIN : clampInteger(n, LUGGAGE_MIN, LUGGAGE_MAX);
  }, [luggageRaw]);

  const passFromCode =
    routeValidation.valid && routeValidation.fromAirport ? routeValidation.fromAirport.code : "—";
  const passToCode =
    routeValidation.valid && routeValidation.toAirport ? routeValidation.toAirport.code : "—";

  // Deterministic barcode bars derived from form state
  const barcodeBars = useMemo(() => {
    const seedStr = `${passFromCode}${passToCode}${date}${displayPassengers}${displayLuggage}${name}`;
    const bars: number[] = [];
    for (let i = 0; i < 28; i++) {
      const ch = seedStr.charCodeAt(i % seedStr.length) || 65;
      bars.push(((ch * (i + 3)) % 3) + 1);
    }
    return bars;
  }, [passFromCode, passToCode, date, displayPassengers, displayLuggage, name]);

  // Subtle ambient plane motion along the boarding pass arc (paused when off-screen or hidden)
  useEffect(() => {
    const g = passPlaneRef.current;
    if (!g) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let tween: gsap.core.Tween | null = null;
    let isVisible = false;

    const syncPlayback = () => {
      if (!tween) return;
      if (isVisible && !document.hidden) tween.play();
      else tween.pause();
    };

    const ctx = gsap.context(() => {
      tween = gsap.fromTo(
        g,
        { x: -18 },
        {
          x: 18,
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          paused: true,
        },
      );
    });

    const target = formCardRef.current ?? (g.closest("section") as Element | null);
    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        syncPlayback();
      },
      { rootMargin: "120px 0px", threshold: 0 },
    );
    if (target) io.observe(target);
    document.addEventListener("visibilitychange", syncPlayback);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      ctx.revert();
    };
  }, [submitted]);

  const markTouched = (...fields: FieldKey[]) => {
    setTouched((prev) => {
      const next = { ...prev };
      for (const f of fields) next[f] = true;
      return next;
    });
  };

  const triggerFieldShakes = (fields: FieldKey[]) => {
    if (!fields.length) return;
    setShakeTick((prev) => {
      const next = { ...prev };
      for (const f of fields) next[f] = prev[f] + 1;
      return next;
    });

    const card = formCardRef.current;
    if (!card) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    gsap.fromTo(
      card,
      { x: -6 },
      {
        x: 0,
        duration: 0.4,
        ease: "elastic.out(1, 0.3)",
        keyframes: [{ x: -6 }, { x: 6 }, { x: -4 }, { x: 4 }, { x: 0 }],
      },
    );
  };

  const focusField = (field: FieldKey) => {
    const map: Record<FieldKey, RefObject<HTMLInputElement | null>> = {
      from: fromInputRef,
      to: toInputRef,
      date: dateInputRef,
      time: timeInputRef,
      passengers: passengersInputRef,
      luggage: luggageInputRef,
      name: nameInputRef,
      email: emailInputRef,
      phone: phoneInputRef,
    };
    requestAnimationFrame(() => {
      map[field].current?.focus();
    });
  };

  const animateStepTransition = (nextStep: number, dir: 1 | -1) => {
    setStep(nextStep);
    requestAnimationFrame(() => {
      if (!stepWrapRef.current) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) return;
      gsap.fromTo(
        stepWrapRef.current,
        { x: dir * 28, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.35, ease: "power3.out" },
      );
    });
  };

  const handleSwapAirports = () => {
    setFrom(to);
    setTo(from);
    setFromOpen(false);
    setToOpen(false);
    setTouched((prev) => ({ ...prev, from: true, to: true }));
  };

  const bumpStepperAnimation = (target: HTMLDivElement | null, dir: 1 | -1) => {
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    gsap.fromTo(
      target,
      { y: dir * 10, opacity: 0.4 },
      { y: 0, opacity: 1, duration: 0.22, ease: "power2.out" },
    );
  };

  const getInvalidFieldsForStep = (stepIndex: number): FieldKey[] => {
    if (stepIndex === 0) {
      const invalid: FieldKey[] = [];
      if (routeValidation.fromError) invalid.push("from");
      if (routeValidation.toError) invalid.push("to");
      return invalid;
    }
    if (stepIndex === 1) {
      const invalid: FieldKey[] = [];
      if (scheduleValidation.dateError) invalid.push("date");
      if (scheduleValidation.timeError) invalid.push("time");
      return invalid;
    }
    if (stepIndex === 2) {
      const invalid: FieldKey[] = [];
      if (passengersError) invalid.push("passengers");
      if (luggageError) invalid.push("luggage");
      return invalid;
    }
    const invalid: FieldKey[] = [];
    if (nameError) invalid.push("name");
    if (emailError) invalid.push("email");
    if (phoneError) invalid.push("phone");
    return invalid;
  };

  const handleNext = () => {
    const invalid = getInvalidFieldsForStep(step);
    if (invalid.length > 0) {
      const stepFields: FieldKey[] =
        step === 0
          ? ["from", "to"]
          : step === 1
            ? ["date", "time"]
            : ["passengers", "luggage"];
      markTouched(...stepFields);
      triggerFieldShakes(invalid);
      focusField(invalid[0]);
      return;
    }
    animateStepTransition(step + 1, 1);
  };

  const handleBack = () => {
    if (step > 0) animateStepTransition(step - 1, -1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    markTouched("from", "to", "date", "time", "passengers", "luggage", "name", "email", "phone");

    // Re-validate ALL steps in order and jump back to earliest invalid step
    for (let s = 0; s <= 3; s++) {
      const invalid = getInvalidFieldsForStep(s);
      if (invalid.length > 0) {
        if (s !== step) {
          animateStepTransition(s, -1);
        }
        triggerFieldShakes(invalid);
        focusField(invalid[0]);
        return;
      }
    }

    const cleanedEmail = normalizeEmail(email);
    setEmail(cleanedEmail);
    setSubmitting(true);

    await new Promise((r) => setTimeout(r, 550));
    setSubmitting(false);
    setSubmitted(true);

    requestAnimationFrame(() => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) return;
      if (stampRef.current) {
        gsap.fromTo(
          stampRef.current,
          { scale: 2.3, opacity: 0, rotate: -14 },
          { scale: 1, opacity: 1, rotate: -8, duration: 0.5, ease: "back.out(1.7)" },
        );
      }
      if (exitPlaneRef.current && exitTrailRef.current) {
        gsap.fromTo(
          exitPlaneRef.current,
          { x: 0, opacity: 1 },
          { x: 260, opacity: 0, duration: 1.25, ease: "power2.in", delay: 0.15 },
        );
        gsap.fromTo(
          exitTrailRef.current,
          { strokeDashoffset: 180, opacity: 0.9 },
          { strokeDashoffset: 0, opacity: 0, duration: 1.2, ease: "power2.out", delay: 0.15 },
        );
      }
    });
  };

  const fromAirport = useMemo(() => findAirport(from), [from]);
  const toAirport = useMemo(() => findAirport(to), [to]);

  const filteredFrom = useMemo(
    () => filterAirports(from, toAirport?.code ?? null),
    [from, toAirport],
  );
  const filteredTo = useMemo(
    () => filterAirports(to, fromAirport?.code ?? null),
    [to, fromAirport],
  );

  // Determine per-field errors shown only after blur/touch
  const shownFromError = touched.from ? routeValidation.fromError : null;
  const shownToError = touched.to ? routeValidation.toError : null;
  const shownDateError = touched.date ? scheduleValidation.dateError : null;
  const shownTimeError = touched.time ? scheduleValidation.timeError : null;
  const shownPassengersError = touched.passengers ? passengersError : null;
  const shownLuggageError = touched.luggage ? luggageError : null;
  const shownNameError = touched.name ? nameError : null;
  const shownEmailError = touched.email ? emailError : null;
  const shownPhoneError = touched.phone ? phoneError : null;

  return (
    <section
      id="quote"
      aria-label="Request a flight"
      className="bg-night text-ivory py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1320px] px-6 md:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16 items-start">
          {/* Left Column */}
          <div className="lg:col-span-5">
            <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-gold mb-4">
              Booking Console
            </p>
            <RevealText
              as="h2"
              mode="lines"
              text="Tell us *where.*"
              className="text-4xl sm:text-5xl md:text-6xl font-normal tracking-[-0.03em] leading-[1.02] text-ivory"
            />

            <ul className="mt-8 space-y-4 border-t border-ivory/15 pt-8 text-sm text-ivory/80">
              <li className="flex items-start gap-3">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-gold shrink-0" />
                <span>Three vetted tail options returned within ten minutes.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-gold shrink-0" />
                <span>Firm all-in figures with crew, fuel and FBO handling included.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-gold shrink-0" />
                <span>No membership contracts or upfront capital commitments.</span>
              </li>
            </ul>

            {preselectedJet ? (
              <div className="mt-8 rounded-xl border border-gold/30 bg-ivory/5 px-4 py-3 text-xs text-ivory/85">
                Preferred class:{" "}
                <span className="font-semibold text-gold">{preselectedJet}</span>
              </div>
            ) : null}
          </div>

          {/* Right Column: Live Boarding Pass + 4-Step Console */}
          <div className="lg:col-span-7 space-y-6">
            {/* Live Boarding Pass Preview */}
            <div className="relative overflow-hidden rounded-2xl border border-gold/35 bg-ivory text-night p-5 sm:p-7 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.5)]">
              {/* Top pass header */}
              <div className="flex items-center justify-between border-b border-dashed border-night/20 pb-4">
                <div className="flex items-center gap-4 text-2xl sm:text-3xl">
                  <SplitFlapCode code={passFromCode} />
                  <svg viewBox="0 0 90 22" className="w-16 sm:w-20 h-5" aria-hidden="true">
                    <path
                      d="M 4 14 Q 45 2 86 14"
                      fill="none"
                      stroke="#C9A96A"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                    <g ref={passPlaneRef} transform="translate(45, 8)">
                      <path d="M 8 0 L -4 -4 L -2 0 L -4 4 Z" fill="#E8714A" />
                    </g>
                  </svg>
                  <SplitFlapCode code={passToCode} />
                </div>

                <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-night/60">
                  AERIS PASS
                </span>
              </div>

              {/* Compact strip on mobile / Full details on sm+ */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-6 text-xs tabular-nums">
                  <div>
                    <div className="text-[10px] tracking-[0.14em] uppercase text-night/50">
                      Date
                    </div>
                    <div className="mt-0.5 font-semibold text-night">
                      {!scheduleValidation.dateError ? date : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] tracking-[0.14em] uppercase text-night/50">
                      ETD
                    </div>
                    <div className="mt-0.5 font-semibold text-night">
                      {!scheduleValidation.timeError ? time : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] tracking-[0.14em] uppercase text-night/50">
                      Pax / Bags
                    </div>
                    <div className="mt-0.5 font-semibold text-night">
                      {displayPassengers} / {displayLuggage}
                    </div>
                  </div>
                  {preselectedJet ? (
                    <div className="hidden sm:block">
                      <div className="text-[10px] tracking-[0.14em] uppercase text-night/50">
                        Class
                      </div>
                      <div className="mt-0.5 font-semibold text-night">{preselectedJet}</div>
                    </div>
                  ) : null}
                </div>

                {/* Dynamic SVG Barcode */}
                <svg
                  viewBox="0 0 112 28"
                  className="hidden sm:block h-7 w-28"
                  aria-hidden="true"
                >
                  {barcodeBars.map((w, idx) => (
                    <rect
                      key={idx}
                      x={idx * 4}
                      y="0"
                      width={w}
                      height="28"
                      fill="#0B1320"
                      fillOpacity={idx % 3 === 0 ? "0.85" : "0.55"}
                    />
                  ))}
                </svg>
              </div>

              {/* Coral Stamp + Departure Plane on Submit */}
              {submitted ? (
                <>
                  <div
                    ref={stampRef}
                    className="pointer-events-none absolute right-6 top-5 rounded-md border-2 border-coral px-3 py-1 text-[11px] font-bold tracking-[0.16em] uppercase text-coral bg-ivory/90"
                  >
                    REQUEST RECEIVED
                  </div>
                  <svg
                    viewBox="0 0 260 32"
                    className="pointer-events-none absolute inset-x-0 bottom-1 h-7 w-full"
                    aria-hidden="true"
                  >
                    <line
                      ref={exitTrailRef}
                      x1="20"
                      y1="16"
                      x2="200"
                      y2="16"
                      stroke="#BCD4E6"
                      strokeWidth="2"
                      strokeDasharray="180"
                    />
                    <g ref={exitPlaneRef} transform="translate(30, 16)">
                      <path d="M 14 0 L -8 -7 L -4 0 L -8 7 Z" fill="#E8714A" />
                    </g>
                  </svg>
                </>
              ) : null}
            </div>

            {/* 4-Step Interactive Console */}
            <div
              ref={formCardRef}
              className="rounded-2xl border border-ivory/15 bg-ivory/5 p-6 sm:p-8"
            >
              {submitted ? (
                <div className="space-y-4 py-2">
                  <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.16em] uppercase text-gold">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Flight brief logged
                  </div>
                  <h3 className="text-2xl font-normal tracking-[-0.02em] text-ivory">
                    Your coordinator is reviewing {passFromCode} → {passToCode}.
                  </h3>
                  <p className="text-sm leading-relaxed text-ivory/75">
                    Tail options and firm pricing for {displayPassengers} passenger
                    {displayPassengers === 1 ? "" : "s"} on {date} at {time} will arrive at{" "}
                    <span className="font-medium text-ivory">{email}</span> within ten minutes.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setStep(0);
                      setTouched(INITIAL_TOUCHED);
                    }}
                    className="mt-2 rounded-full border border-gold/50 px-5 py-2.5 text-xs font-medium text-gold hover:bg-gold hover:text-night transition-colors cursor-pointer"
                  >
                    Start another request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  {/* Step Header + Gold Progress Bar */}
                  <div className="mb-7">
                    <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.16em] uppercase text-mist/80 mb-3">
                      <span>
                        Step 0{step + 1} / 04 · {STEP_LABELS[step]}
                      </span>
                      <span className="tabular-nums text-gold">
                        {Math.round(((step + 1) / 4) * 100)}%
                      </span>
                    </div>
                    <div className="h-0.5 w-full bg-ivory/15 overflow-hidden">
                      <div
                        style={{ width: `${((step + 1) / 4) * 100}%` }}
                        className="h-full bg-gold transition-all duration-300"
                      />
                    </div>
                  </div>

                  {/* Step Body */}
                  <div ref={stepWrapRef} className="min-h-[155px]">
                    {step === 0 && (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto_1fr] items-start">
                        <div className="relative">
                          <FloatingInput
                            id="q-from"
                            label="Departure (From)"
                            value={from}
                            inputRef={fromInputRef}
                            error={shownFromError}
                            errorId="q-from-error"
                            isValid={!routeValidation.fromError}
                            shakeKey={shakeTick.from}
                            onChange={(v) => {
                              setFrom(v);
                              setFromOpen(true);
                            }}
                            onFocus={() => setFromOpen(true)}
                            onBlur={() => {
                              setFromOpen(false);
                              markTouched("from");
                            }}
                          />
                          {fromOpen && filteredFrom.length > 0 && (
                            <ul
                              role="listbox"
                              aria-label="Departure airports"
                              className="absolute left-0 right-0 top-[56px] z-30 mt-1 max-h-48 overflow-auto rounded-lg border border-gold/30 bg-night py-1 text-xs shadow-xl"
                            >
                              {filteredFrom.map((ap) => (
                                <li key={ap.code}>
                                  <button
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      setFrom(formatAirportDisplay(ap));
                                      setFromOpen(false);
                                      markTouched("from");
                                    }}
                                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-ivory hover:bg-gold/15 cursor-pointer"
                                  >
                                    <span className="truncate">
                                      {ap.city}, {ap.country} ·{" "}
                                      <span className="text-ivory/60">{ap.airport}</span>
                                    </span>
                                    <span className="font-semibold text-gold shrink-0">
                                      {ap.code}
                                    </span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="flex justify-center pt-1 sm:pt-5">
                          <button
                            type="button"
                            onClick={handleSwapAirports}
                            aria-label="Swap departure and destination"
                            title="Swap departure and destination"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ivory/20 text-gold hover:border-gold hover:bg-gold/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-gold"
                          >
                            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="relative">
                          <FloatingInput
                            id="q-to"
                            label="Destination (To)"
                            value={to}
                            inputRef={toInputRef}
                            error={shownToError}
                            errorId="q-to-error"
                            isValid={!routeValidation.toError}
                            shakeKey={shakeTick.to}
                            onChange={(v) => {
                              setTo(v);
                              setToOpen(true);
                            }}
                            onFocus={() => setToOpen(true)}
                            onBlur={() => {
                              setToOpen(false);
                              markTouched("to");
                            }}
                          />
                          {toOpen && filteredTo.length > 0 && (
                            <ul
                              role="listbox"
                              aria-label="Destination airports"
                              className="absolute left-0 right-0 top-[56px] z-30 mt-1 max-h-48 overflow-auto rounded-lg border border-gold/30 bg-night py-1 text-xs shadow-xl"
                            >
                              {filteredTo.map((ap) => (
                                <li key={ap.code}>
                                  <button
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      setTo(formatAirportDisplay(ap));
                                      setToOpen(false);
                                      markTouched("to");
                                    }}
                                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-ivory hover:bg-gold/15 cursor-pointer"
                                  >
                                    <span className="truncate">
                                      {ap.city}, {ap.country} ·{" "}
                                      <span className="text-ivory/60">{ap.airport}</span>
                                    </span>
                                    <span className="font-semibold text-gold shrink-0">
                                      {ap.code}
                                    </span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}

                    {step === 1 && (
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        <FloatingInput
                          id="q-date"
                          label="Departure Date"
                          type="date"
                          value={date}
                          min={minDate}
                          max={maxDate}
                          inputRef={dateInputRef}
                          error={shownDateError}
                          errorId="q-date-error"
                          isValid={!scheduleValidation.dateError}
                          shakeKey={shakeTick.date}
                          onChange={(v) => {
                            setDate(v);
                          }}
                          onBlur={() => markTouched("date")}
                        />
                        <FloatingInput
                          id="q-time"
                          label="Preferred Departure Time"
                          type="time"
                          value={time}
                          inputRef={timeInputRef}
                          error={shownTimeError}
                          errorId="q-time-error"
                          isValid={!scheduleValidation.timeError}
                          shakeKey={shakeTick.time}
                          onChange={(v) => {
                            setTime(v);
                          }}
                          onBlur={() => markTouched("time")}
                        />
                      </div>
                    )}

                    {step === 2 && (
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        <div>
                          <div className="flex items-center justify-between rounded-xl border border-ivory/15 bg-night/50 px-5 py-4">
                            <div>
                              <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] uppercase text-gold">
                                <span>Passengers</span>
                                {!passengersError ? (
                                  <Check className="h-3 w-3 text-gold" aria-hidden="true" />
                                ) : null}
                              </div>
                              <div className="text-xs text-ivory/60 mt-0.5">Cabin seats (1–19)</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label="Decrease passengers"
                                disabled={displayPassengers <= PASSENGERS_MIN}
                                onClick={() => {
                                  const next = clampInteger(
                                    displayPassengers - 1,
                                    PASSENGERS_MIN,
                                    PASSENGERS_MAX,
                                  );
                                  setPassengersRaw(String(next));
                                  markTouched("passengers");
                                  bumpStepperAnimation(paxBounceRef.current, -1);
                                }}
                                className="h-9 w-9 rounded-full border border-ivory/25 flex items-center justify-center hover:border-gold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <div ref={paxBounceRef}>
                                <input
                                  ref={passengersInputRef}
                                  id="q-passengers"
                                  type="text"
                                  inputMode="numeric"
                                  aria-label="Passengers"
                                  aria-invalid={shownPassengersError ? true : undefined}
                                  aria-describedby={
                                    shownPassengersError ? "q-passengers-error" : undefined
                                  }
                                  value={passengersRaw}
                                  onChange={(e) => {
                                    setPassengersRaw(sanitizeIntegerString(e.target.value));
                                  }}
                                  onPaste={(e) => {
                                    e.preventDefault();
                                    const pasted = e.clipboardData.getData("text");
                                    setPassengersRaw(sanitizeIntegerString(pasted));
                                  }}
                                  onBlur={() => markTouched("passengers")}
                                  className="w-10 border-b border-transparent bg-transparent text-center text-base font-semibold tabular-nums text-ivory focus:border-gold focus:outline-none"
                                />
                              </div>
                              <button
                                type="button"
                                aria-label="Increase passengers"
                                disabled={displayPassengers >= PASSENGERS_MAX}
                                onClick={() => {
                                  const next = clampInteger(
                                    displayPassengers + 1,
                                    PASSENGERS_MIN,
                                    PASSENGERS_MAX,
                                  );
                                  setPassengersRaw(String(next));
                                  markTouched("passengers");
                                  bumpStepperAnimation(paxBounceRef.current, 1);
                                }}
                                className="h-9 w-9 rounded-full border border-ivory/25 flex items-center justify-center hover:border-gold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                          {shownPassengersError ? (
                            <p
                              id="q-passengers-error"
                              role="alert"
                              aria-live="polite"
                              className="mt-1.5 text-[11px] font-medium text-coral"
                            >
                              {shownPassengersError}
                            </p>
                          ) : null}
                        </div>

                        <div>
                          <div className="flex items-center justify-between rounded-xl border border-ivory/15 bg-night/50 px-5 py-4">
                            <div>
                              <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] uppercase text-gold">
                                <span>Luggage</span>
                                {!luggageError ? (
                                  <Check className="h-3 w-3 text-gold" aria-hidden="true" />
                                ) : null}
                              </div>
                              <div className="text-xs text-ivory/60 mt-0.5">Standard cases (0–30)</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label="Decrease luggage"
                                disabled={displayLuggage <= LUGGAGE_MIN}
                                onClick={() => {
                                  const next = clampInteger(
                                    displayLuggage - 1,
                                    LUGGAGE_MIN,
                                    LUGGAGE_MAX,
                                  );
                                  setLuggageRaw(String(next));
                                  markTouched("luggage");
                                  bumpStepperAnimation(lugBounceRef.current, -1);
                                }}
                                className="h-9 w-9 rounded-full border border-ivory/25 flex items-center justify-center hover:border-gold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <div ref={lugBounceRef}>
                                <input
                                  ref={luggageInputRef}
                                  id="q-luggage"
                                  type="text"
                                  inputMode="numeric"
                                  aria-label="Luggage pieces"
                                  aria-invalid={shownLuggageError ? true : undefined}
                                  aria-describedby={
                                    shownLuggageError ? "q-luggage-error" : undefined
                                  }
                                  value={luggageRaw}
                                  onChange={(e) => {
                                    setLuggageRaw(sanitizeIntegerString(e.target.value));
                                  }}
                                  onPaste={(e) => {
                                    e.preventDefault();
                                    const pasted = e.clipboardData.getData("text");
                                    setLuggageRaw(sanitizeIntegerString(pasted));
                                  }}
                                  onBlur={() => markTouched("luggage")}
                                  className="w-10 border-b border-transparent bg-transparent text-center text-base font-semibold tabular-nums text-ivory focus:border-gold focus:outline-none"
                                />
                              </div>
                              <button
                                type="button"
                                aria-label="Increase luggage"
                                disabled={displayLuggage >= LUGGAGE_MAX}
                                onClick={() => {
                                  const next = clampInteger(
                                    displayLuggage + 1,
                                    LUGGAGE_MIN,
                                    LUGGAGE_MAX,
                                  );
                                  setLuggageRaw(String(next));
                                  markTouched("luggage");
                                  bumpStepperAnimation(lugBounceRef.current, 1);
                                }}
                                className="h-9 w-9 rounded-full border border-ivory/25 flex items-center justify-center hover:border-gold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                          {shownLuggageError ? (
                            <p
                              id="q-luggage-error"
                              role="alert"
                              aria-live="polite"
                              className="mt-1.5 text-[11px] font-medium text-coral"
                            >
                              {shownLuggageError}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    )}

                    {step === 3 && (
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                        <FloatingInput
                          id="q-name"
                          label="Full Name"
                          autoComplete="name"
                          value={name}
                          inputRef={nameInputRef}
                          error={shownNameError}
                          errorId="q-name-error"
                          isValid={!nameError}
                          shakeKey={shakeTick.name}
                          onChange={(val) => setName(sanitizeNameInput(val))}
                          onPaste={(e) => {
                            e.preventDefault();
                            const pasted = e.clipboardData.getData("text");
                            const input = e.currentTarget;
                            const start = input.selectionStart ?? name.length;
                            const end = input.selectionEnd ?? name.length;
                            const nextRaw = name.slice(0, start) + pasted + name.slice(end);
                            setName(sanitizeNameInput(nextRaw));
                          }}
                          onBlur={() => {
                            setName((prev) => prev.trim());
                            markTouched("name");
                          }}
                        />
                        <FloatingInput
                          id="q-email"
                          label="Email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          value={email}
                          inputRef={emailInputRef}
                          error={shownEmailError}
                          errorId="q-email-error"
                          isValid={!emailError}
                          shakeKey={shakeTick.email}
                          onChange={(val) => setEmail(val)}
                          onBlur={() => {
                            setEmail((prev) => normalizeEmail(prev));
                            markTouched("email");
                          }}
                        />
                        <FloatingInput
                          id="q-phone"
                          label="Phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          value={phone}
                          inputRef={phoneInputRef}
                          error={shownPhoneError}
                          errorId="q-phone-error"
                          isValid={!phoneError}
                          shakeKey={shakeTick.phone}
                          onChange={(val) => setPhone(sanitizePhoneInput(val))}
                          onPaste={(e) => {
                            e.preventDefault();
                            const pasted = e.clipboardData.getData("text");
                            const input = e.currentTarget;
                            const start = input.selectionStart ?? phone.length;
                            const end = input.selectionEnd ?? phone.length;
                            const nextRaw = phone.slice(0, start) + pasted + phone.slice(end);
                            setPhone(sanitizePhoneInput(nextRaw));
                          }}
                          onBlur={() => markTouched("phone")}
                        />
                      </div>
                    )}
                  </div>

                  {/* Step Controls */}
                  <div className="mt-8 flex items-center justify-between gap-4 border-t border-ivory/12 pt-6">
                    <div>
                      {step > 0 ? (
                        <button
                          type="button"
                          onClick={handleBack}
                          className="inline-flex items-center gap-2 text-xs font-medium text-ivory/75 hover:text-ivory cursor-pointer"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Back</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-2 text-xs text-ivory/55">
                          <Plane className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                          24/7 dispatch
                        </span>
                      )}
                    </div>

                    {step < 3 ? (
                      <Magnetic>
                        <button
                          type="button"
                          onClick={handleNext}
                          aria-disabled={!currentStepValid}
                          className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-xs font-semibold tracking-[0.06em] uppercase text-night hover:bg-gold/90 transition-colors cursor-pointer aria-[disabled=true]:opacity-45 aria-[disabled=true]:cursor-not-allowed"
                        >
                          <span>Continue</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </Magnetic>
                    ) : (
                      <Magnetic>
                        <button
                          type="submit"
                          disabled={submitting}
                          aria-disabled={submitting || !allStepsValid}
                          className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-xs font-semibold tracking-[0.06em] uppercase text-night hover:bg-gold/90 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed aria-[disabled=true]:opacity-45 aria-[disabled=true]:cursor-not-allowed"
                        >
                          <span>{submitting ? "Dispatching…" : "Confirm request"}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </Magnetic>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
