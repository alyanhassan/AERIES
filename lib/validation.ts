export interface AirportOption {
  code: string;
  city: string;
  country: string;
  airport: string;
}

export const AIRPORTS: AirportOption[] = [
  { code: "KHI", city: "Karachi", country: "Pakistan", airport: "Jinnah International (Hangar 7)" },
  { code: "LHE", city: "Lahore", country: "Pakistan", airport: "Allama Iqbal Executive" },
  { code: "ISB", city: "Islamabad", country: "Pakistan", airport: "New Islamabad VIP" },
  { code: "DXB", city: "Dubai", country: "United Arab Emirates", airport: "Al Maktoum VIP Terminal" },
  { code: "AUH", city: "Abu Dhabi", country: "United Arab Emirates", airport: "Al Bateen Executive" },
  { code: "DOH", city: "Doha", country: "Qatar", airport: "Hamad Executive Terminal" },
  { code: "RUH", city: "Riyadh", country: "Saudi Arabia", airport: "King Khalid Private Aviation" },
  { code: "JED", city: "Jeddah", country: "Saudi Arabia", airport: "King Abdulaziz Royal Terminal" },
  { code: "MCT", city: "Muscat", country: "Oman", airport: "Muscat Executive Jet" },
  { code: "BAH", city: "Manama", country: "Bahrain", airport: "Bahrain Private Terminal" },
  { code: "KWI", city: "Kuwait City", country: "Kuwait", airport: "Kuwait Executive Aviation" },
  { code: "LHR", city: "London", country: "United Kingdom", airport: "Farnborough Private" },
  { code: "LTN", city: "Luton", country: "United Kingdom", airport: "Signature Executive FBO" },
  { code: "MAN", city: "Manchester", country: "United Kingdom", airport: "Manchester Private Terminal" },
  { code: "GVA", city: "Geneva", country: "Switzerland", airport: "Cointrin Private" },
  { code: "ZRH", city: "Zurich", country: "Switzerland", airport: "General Aviation Center" },
  { code: "CDG", city: "Paris", country: "France", airport: "Le Bourget / CDG Executive" },
  { code: "NCE", city: "Nice", country: "France", airport: "Côte d'Azur Aviation Générale" },
  { code: "IST", city: "Istanbul", country: "Turkey", airport: "General Aviation Terminal" },
  { code: "MXP", city: "Milan", country: "Italy", airport: "Malpensa Prime FBO" },
  { code: "FCO", city: "Rome", country: "Italy", airport: "Ciampino Executive" },
  { code: "FRA", city: "Frankfurt", country: "Germany", airport: "Frankfurt Egelsbach FBO" },
  { code: "MUC", city: "Munich", country: "Germany", airport: "Oberpfaffenhofen Executive" },
  { code: "ATH", city: "Athens", country: "Greece", airport: "Eleftherios Venizelos GAT" },
  { code: "MLE", city: "Maldives", country: "Maldives", airport: "Velana Executive" },
  { code: "SIN", city: "Singapore", country: "Singapore", airport: "Seletar JetQuay FBO" },
  { code: "BOM", city: "Mumbai", country: "India", airport: "Chhatrapati Shivaji General Aviation" },
  { code: "DEL", city: "New Delhi", country: "India", airport: "Indira Gandhi Executive" },
  { code: "BKK", city: "Bangkok", country: "Thailand", airport: "Don Mueang Mjets FBO" },
  { code: "HKG", city: "Hong Kong", country: "Hong Kong", airport: "Hong Kong Business Aviation Centre" },
  { code: "HND", city: "Tokyo", country: "Japan", airport: "Haneda Premier Gate" },
  { code: "JFK", city: "New York", country: "United States", airport: "JFK Private Jet Center" },
  { code: "TEB", city: "Teterboro", country: "United States", airport: "Teterboro FBO" },
  { code: "MIA", city: "Miami", country: "United States", airport: "Opa-locka Executive" },
  { code: "LAX", city: "Los Angeles", country: "United States", airport: "Van Nuys FBO" },
];

export const PASSENGERS_MIN = 1;
export const PASSENGERS_MAX = 19;
export const LUGGAGE_MIN = 0;
export const LUGGAGE_MAX = 30;

export const NAME_REGEX = /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,59}$/u;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function formatAirportDisplay(ap: AirportOption): string {
  return `${ap.city} (${ap.code})`;
}

export function findAirport(input: string): AirportOption | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();

  // Match "City (IATA)" exactly against known airports
  const parenMatch = trimmed.match(/^(.+?)\s*\(([A-Za-z]{3})\)$/);
  if (parenMatch) {
    const cityPart = parenMatch[1].trim().toLowerCase();
    const codePart = parenMatch[2].toUpperCase();
    const match = AIRPORTS.find(
      (a) => a.code.toUpperCase() === codePart && a.city.toLowerCase() === cityPart,
    );
    if (match) return match;
  }

  // Exact IATA code match (case-insensitive)
  if (/^[a-zA-Z]{3}$/.test(trimmed)) {
    const codeMatch = AIRPORTS.find((a) => a.code.toUpperCase() === trimmed.toUpperCase());
    if (codeMatch) return codeMatch;
  }

  // Exact city name match (case-insensitive)
  const cityMatch = AIRPORTS.find((a) => a.city.toLowerCase() === lower);
  return cityMatch ?? null;
}

export function filterAirports(query: string, excludeCode?: string | null): AirportOption[] {
  const q = query.trim().toLowerCase();
  const excluded = excludeCode ? excludeCode.toUpperCase() : null;

  return AIRPORTS.filter((a) => {
    if (excluded && a.code.toUpperCase() === excluded) return false;
    if (!q) return true;
    const haystack = `${a.city} ${a.code} ${a.country} ${a.airport} ${a.city} (${a.code})`.toLowerCase();
    return haystack.includes(q);
  });
}

export interface RouteValidationResult {
  valid: boolean;
  fromAirport: AirportOption | null;
  toAirport: AirportOption | null;
  fromError: string | null;
  toError: string | null;
}

export function validateRoute(fromInput: string, toInput: string): RouteValidationResult {
  const fromAirport = findAirport(fromInput);
  const toAirport = findAirport(toInput);

  let fromError: string | null = fromAirport ? null : "Please choose an airport from the list";
  let toError: string | null = toAirport ? null : "Please choose an airport from the list";

  if (
    fromAirport &&
    toAirport &&
    fromAirport.code.toUpperCase() === toAirport.code.toUpperCase()
  ) {
    toError = "Departure and destination must be different";
  }

  return {
    valid: Boolean(fromAirport && toAirport && !fromError && !toError),
    fromAirport,
    toAirport,
    fromError,
    toError,
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toLocalDateString(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getDateBounds(now = new Date()): { minDate: string; maxDate: string } {
  const minDate = toLocalDateString(now);
  const maxD = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
  const maxDate = toLocalDateString(maxD);
  return { minDate, maxDate };
}

export function validateDepartureDate(dateStr: string, now = new Date()): string | null {
  const trimmed = dateStr.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return "Select a valid departure date";
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return "Select a valid departure date";
  }

  const { minDate, maxDate } = getDateBounds(now);
  if (trimmed < minDate) {
    return "Departure date cannot be in the past";
  }
  if (trimmed > maxDate) {
    return "Departure date cannot be more than 12 months ahead";
  }
  return null;
}

export function validateDepartureTime(
  dateStr: string,
  timeStr: string,
  now = new Date(),
): string | null {
  const trimmedTime = timeStr.trim();
  const timeMatch = trimmedTime.match(/^(\d{2}):(\d{2})$/);
  if (!timeMatch) {
    return "Select a valid departure time";
  }

  const hh = Number(timeMatch[1]);
  const mm = Number(timeMatch[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return "Select a valid departure time";
  }

  const { minDate } = getDateBounds(now);
  if (dateStr.trim() === minDate) {
    const dep = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
    const threeHoursMs = 3 * 60 * 60 * 1000;
    if (dep.getTime() - now.getTime() < threeHoursMs) {
      return "Departure time must be at least 3 hours from now";
    }
  }

  return null;
}

export interface ScheduleValidationResult {
  valid: boolean;
  dateError: string | null;
  timeError: string | null;
}

export function validateSchedule(
  dateStr: string,
  timeStr: string,
  now = new Date(),
): ScheduleValidationResult {
  const dateError = validateDepartureDate(dateStr, now);
  const timeError = validateDepartureTime(dateStr, timeStr, now);
  return {
    valid: !dateError && !timeError,
    dateError,
    timeError,
  };
}

export function sanitizeIntegerString(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function clampInteger(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

export function validatePassengers(rawOrNum: string | number): string | null {
  const str = typeof rawOrNum === "number" ? String(rawOrNum) : rawOrNum.trim();
  if (!/^\d+$/.test(str)) {
    return `Passengers must be between ${PASSENGERS_MIN} and ${PASSENGERS_MAX}`;
  }
  const n = Number(str);
  if (!Number.isInteger(n) || n < PASSENGERS_MIN || n > PASSENGERS_MAX) {
    return `Passengers must be between ${PASSENGERS_MIN} and ${PASSENGERS_MAX}`;
  }
  return null;
}

export function validateLuggage(rawOrNum: string | number): string | null {
  const str = typeof rawOrNum === "number" ? String(rawOrNum) : rawOrNum.trim();
  if (!/^\d+$/.test(str)) {
    return `Luggage must be between ${LUGGAGE_MIN} and ${LUGGAGE_MAX} pieces`;
  }
  const n = Number(str);
  if (!Number.isInteger(n) || n < LUGGAGE_MIN || n > LUGGAGE_MAX) {
    return `Luggage must be between ${LUGGAGE_MIN} and ${LUGGAGE_MAX} pieces`;
  }
  return null;
}

export function sanitizeNameInput(raw: string): string {
  return raw.replace(/[^\p{L}\p{M} .'-]/gu, "").slice(0, 60);
}

export function validateName(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || !NAME_REGEX.test(trimmed)) {
    return "Name can only contain letters";
  }
  return null;
}

export function sanitizePhoneInput(raw: string): string {
  const kept = raw.replace(/[^0-9+\s-]/g, "");
  if (!kept) return "";
  const hasLeadingPlus = kept.startsWith("+");
  const rest = kept.replace(/\+/g, "");
  return hasLeadingPlus ? `+${rest}` : rest;
}

export function validatePhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "Enter a valid phone number (digits only)";
  }
  if (/[^0-9+\s-]/.test(trimmed)) {
    return "Enter a valid phone number (digits only)";
  }
  if (trimmed.indexOf("+", 1) !== -1) {
    return "Enter a valid phone number (digits only)";
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    return "Enter a valid phone number (digits only)";
  }
  return null;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateEmail(raw: string): string | null {
  const normalized = normalizeEmail(raw);
  if (!normalized || !EMAIL_REGEX.test(normalized)) {
    return "Enter a valid email address";
  }
  return null;
}
