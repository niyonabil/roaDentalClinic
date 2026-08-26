/**
 * ROA Dental - Patient Age & Date of Birth Utilities
 * Provides standard, accurate age calculations and localized formatting across all views.
 */

/**
 * Calculates the exact age in years from a date of birth.
 * Returns null if the birth date is invalid or missing.
 */
export function calculateAge(birthDate: string | Date | null | undefined): number | null {
  if (!birthDate) return null;

  let birth: Date;
  if (birthDate instanceof Date) {
    birth = birthDate;
  } else if (typeof birthDate === 'string') {
    const trimmed = birthDate.trim();
    if (!trimmed) return null;

    // Support DD/MM/YYYY format if entered
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
      const [d, m, y] = trimmed.split('/').map(Number);
      birth = new Date(y, m - 1, d);
    } else {
      birth = new Date(trimmed);
    }
  } else {
    return null;
  }

  if (isNaN(birth.getTime())) {
    return null;
  }

  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  return Math.max(0, age);
}

/**
 * Calculates age in months for infants / toddlers under 2 years old.
 */
export function calculateAgeInMonths(birthDate: string | Date | null | undefined): number | null {
  if (!birthDate) return null;

  const birth = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;
  if (isNaN(birth.getTime())) return null;

  const today = new Date();
  let months = (today.getFullYear() - birth.getFullYear()) * 12 + (today.getMonth() - birth.getMonth());
  if (today.getDate() < birth.getDate()) {
    months--;
  }
  return Math.max(0, months);
}

/**
 * Formats a patient's age into a human-readable French string.
 * Examples:
 * - "28 ans"
 * - "1 an"
 * - "9 mois" (for infants under 1 year)
 * - "N/A" (if date is invalid/missing)
 */
export function formatPatientAge(
  birthDate: string | Date | null | undefined,
  fallback = '—'
): string {
  if (!birthDate) return fallback;

  const age = calculateAge(birthDate);
  if (age === null) return fallback;

  if (age === 0) {
    const months = calculateAgeInMonths(birthDate);
    if (months !== null && months > 0) {
      return `${months} mois`;
    }
    return '< 1 mois';
  }

  if (age === 1) {
    return '1 an';
  }

  return `${age} ans`;
}

/**
 * Formats full age and birth date label.
 * Example: "28 ans (14/05/1996)" or "28 ans (1996-05-14)"
 */
export function formatAgeWithBirthDate(
  birthDate: string | Date | null | undefined,
  fallback = 'Date non renseignée'
): string {
  if (!birthDate) return fallback;
  const ageStr = formatPatientAge(birthDate, '');
  const dateStr = typeof birthDate === 'string' ? birthDate : birthDate.toISOString().split('T')[0];
  
  if (!ageStr) return dateStr;
  return `${ageStr} (${dateStr})`;
}
