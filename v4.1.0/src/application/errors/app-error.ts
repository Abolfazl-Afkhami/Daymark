export type AppErrorCode =
  | 'ERR_NOT_FOUND'
  | 'ERR_INVALID_TARAZ_CEILING'
  | 'ERR_DB_CONSTRAINT'
  | 'ERR_BACKUP_INTEGRITY'
  | 'ERR_RESTORE_FAILED'
  | 'ERR_INVALID_INPUT'
  | 'ERR_CANNOT_DELETE_SYSTEM_CATEGORY'
  | 'ERR_UNKNOWN';

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly details?: string;

  constructor(code: AppErrorCode, details?: string) {
    super(details ? `${code}: ${details}` : code);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
  }
}

export function normalizeAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  const raw = err instanceof Error ? err.message : String(err ?? '');

  if (raw.includes('ERR_BACKUP_INTEGRITY')) return new AppError('ERR_BACKUP_INTEGRITY', raw);
  if (raw.includes('ERR_RESTORE_FAILED')) return new AppError('ERR_RESTORE_FAILED', raw);
  if (raw.includes('ERR_INVALID_TARAZ_CEILING')) return new AppError('ERR_INVALID_TARAZ_CEILING', raw);
  if (raw.includes('ERR_CANNOT_DELETE_SYSTEM_CATEGORY')) {
    return new AppError('ERR_CANNOT_DELETE_SYSTEM_CATEGORY', raw);
  }
  if (raw.includes('ERR_NOT_FOUND')) return new AppError('ERR_NOT_FOUND', raw);
  if (raw.includes('ERR_INVALID_INPUT')) return new AppError('ERR_INVALID_INPUT', raw);
  if (raw.toLowerCase().includes('constraint')) return new AppError('ERR_DB_CONSTRAINT', raw);
  return new AppError('ERR_UNKNOWN', raw);
}
