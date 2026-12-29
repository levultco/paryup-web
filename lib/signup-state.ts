// Estado de registro compartido entre servidor y cliente. Las reglas de nombre de usuario son
// las del backend (users/username.util.ts): 3-30 caracteres, letras, números, "." y "_".
export const USERNAME_REGEX = /^[a-z0-9_.]{3,30}$/i;

export function normalizeUsername(value: string): string {
  return value.trim().replace(/^@+/, "").toLowerCase();
}

export function isBasicProfileComplete(user: {
  name?: string | null;
  nickname?: string | null;
  basicProfileCompletedAt?: string | null;
}): boolean {
  return (
    !!user.basicProfileCompletedAt &&
    (user.name?.trim().length ?? 0) >= 2 &&
    !!user.nickname &&
    USERNAME_REGEX.test(user.nickname)
  );
}

export type SignupStep = "verify" | "profile" | null;

/** Siguiente paso pendiente de la cuenta (null = registro completo). Se deriva siempre del backend. */
export function nextSignupStep(user: {
  emailVerified: boolean;
  basicProfileComplete: boolean;
}): SignupStep {
  if (!user.emailVerified) return "verify";
  if (!user.basicProfileComplete) return "profile";
  return null;
}

export const MINIMUM_AGE = 18;

export function maskBirthDate(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join("/");
}

export function parseBirthDate(value: string, now = new Date()): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    year < 1900 ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    date.getTime() > now.getTime()
  ) {
    return null;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function isAdult(birthDate: string, now = new Date()): boolean {
  const limit = Date.UTC(
    now.getUTCFullYear() - MINIMUM_AGE,
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  return Date.parse(`${birthDate}T00:00:00.000Z`) <= limit;
}
