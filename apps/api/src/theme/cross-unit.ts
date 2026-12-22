/**
 * The one rule for "cross-unit" — docs/planning/monthly-theme-collaboration.md, B1.
 * Everything in the collaboration theme that asks "did this cross a unit line?"
 * asks it here, and nowhere else.
 *
 * A unit is the triple (department, district, organization). Two people are in
 * different units when any part differs. A person with no unit at all never
 * counts: we do not guess where someone works.
 */
export interface UnitOf {
  departmentId: string | null;
  districtId: string | null;
  organizationId: string | null;
}

function hasUnit(person: UnitOf): boolean {
  return Boolean(person.departmentId || person.districtId || person.organizationId);
}

export function isCrossUnit(a: UnitOf, b: UnitOf): boolean {
  if (!hasUnit(a) || !hasUnit(b)) return false;
  return (
    a.departmentId !== b.departmentId || a.districtId !== b.districtId || a.organizationId !== b.organizationId
  );
}

export interface Partners {
  partnerDepartmentIds: readonly string[];
  partnerDistrictIds: readonly string[];
}

/** Distinct partner units on a piece of content or a project. */
export function partnerCount(item: Partners): number {
  return new Set(item.partnerDepartmentIds).size + new Set(item.partnerDistrictIds).size;
}

/**
 * Content is a collaboration when two or more units worked on it. It is never
 * inferred from the audience: a wide audience is not a collaboration.
 */
export function isJoint(item: Partners): boolean {
  return partnerCount(item) >= 2;
}

/** A stable key for a unit, for counting distinct units. */
export function unitKey(kind: "department" | "district", id: string): string {
  return `${kind}:${id}`;
}
