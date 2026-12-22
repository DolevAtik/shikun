import { describe, expect, it } from "vitest";
import { isCrossUnit, isJoint, partnerCount } from "./cross-unit";

const none = { departmentId: null, districtId: null, organizationId: null };
const hqPlanning = { departmentId: "planning", districtId: null, organizationId: "moch" };
const hqLegal = { departmentId: "legal", districtId: null, organizationId: "moch" };
const haifa = { departmentId: null, districtId: "haifa", organizationId: "moch" };
const haifaPlanning = { departmentId: "planning", districtId: "haifa", organizationId: "moch" };
const amidar = { departmentId: null, districtId: null, organizationId: "amidar" };

describe("isCrossUnit", () => {
  it("is false within one unit", () => {
    expect(isCrossUnit(hqPlanning, { ...hqPlanning })).toBe(false);
  });

  it("is true across departments", () => {
    expect(isCrossUnit(hqPlanning, hqLegal)).toBe(true);
  });

  it("is true between HQ and a district", () => {
    expect(isCrossUnit(hqPlanning, haifa)).toBe(true);
  });

  it("is true for the same department in a different district", () => {
    expect(isCrossUnit(hqPlanning, haifaPlanning)).toBe(true);
  });

  it("is true between the Ministry and a related body", () => {
    expect(isCrossUnit(haifa, amidar)).toBe(true);
  });

  it("never counts someone with no unit, on either side", () => {
    expect(isCrossUnit(none, hqPlanning)).toBe(false);
    expect(isCrossUnit(hqPlanning, none)).toBe(false);
    expect(isCrossUnit(none, none)).toBe(false);
  });

  it("is symmetric", () => {
    expect(isCrossUnit(haifa, hqLegal)).toBe(isCrossUnit(hqLegal, haifa));
  });
});

describe("isJoint", () => {
  it("needs two distinct partner units", () => {
    expect(isJoint({ partnerDepartmentIds: [], partnerDistrictIds: [] })).toBe(false);
    expect(isJoint({ partnerDepartmentIds: ["planning"], partnerDistrictIds: [] })).toBe(false);
    expect(isJoint({ partnerDepartmentIds: ["planning"], partnerDistrictIds: ["haifa"] })).toBe(true);
    expect(isJoint({ partnerDepartmentIds: ["planning", "legal"], partnerDistrictIds: [] })).toBe(true);
  });

  it("does not count the same unit twice", () => {
    expect(partnerCount({ partnerDepartmentIds: ["planning", "planning"], partnerDistrictIds: [] })).toBe(1);
    expect(isJoint({ partnerDepartmentIds: ["planning", "planning"], partnerDistrictIds: [] })).toBe(false);
  });
});
