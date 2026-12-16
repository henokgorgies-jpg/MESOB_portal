import { ForbiddenException } from '@nestjs/common';

export interface AuthenticatedUserContext {
  id: string;
  roles?: string[];
  institutionIds?: string[];
  emailVerified?: boolean;
  phoneVerified?: boolean;
}

const INSTITUTION_SCOPED_ROLES = new Set([
  'institution_admin',
  'service_officer',
  'queue_officer',
]);

export function isInstitutionScopedUser(user?: AuthenticatedUserContext | null): boolean {
  if (!user || !Array.isArray(user.roles)) {
    return true;
  }
  return user.roles.some((role) => INSTITUTION_SCOPED_ROLES.has(role));
}

export function getAllowedInstitutionIds(
  user?: AuthenticatedUserContext | null,
): string[] | null {
  if (!isInstitutionScopedUser(user)) {
    return null;
  }
  return Array.isArray(user?.institutionIds) ? user.institutionIds : [];
}

export function assertInstitutionAccess(
  user: AuthenticatedUserContext | null | undefined,
  institutionId: string | null | undefined,
  message = 'Access denied for this institution',
): void {
  const allowedIds = getAllowedInstitutionIds(user);
  if (allowedIds === null) {
    return;
  }
  if (!institutionId || !allowedIds.includes(institutionId)) {
    throw new ForbiddenException(message);
  }
}
