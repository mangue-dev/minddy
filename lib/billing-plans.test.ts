import { describe, expect, it } from "vitest";
import { INITIAL_DATA_MIGRATION, readMigration } from "@/test/sql-migrations";
import {
  BILLABLE_FEATURES,
  BILLING_PLANS,
  USAGE_SEGMENTS,
  coerceBillingPlanId,
  getBillingPlan,
  nextBillingPlanId,
  annualFreeMonths,
  annualMonthlyEquivalentEur,
  defaultPlanPrices,
} from "./billing-plans";

/**
 * The scale of the plans, from the point of view of "what to offer to someone who has exhausted
 * their budget?" ". What matters: never propose a dead end — a plan that
 * doesn't exist, or that wouldn't result in more budget.
 */

describe("coerceBillingPlanId", () => {
  it("reads the two plans Cloud replaced as Cloud (MIN-1040)", () => {
    expect(coerceBillingPlanId("go")).toBe("cloud");
    expect(coerceBillingPlanId("pro")).toBe("cloud");
  });

  it("keeps current plans and refuses anything else", () => {
    expect(coerceBillingPlanId("free")).toBe("free");
    expect(coerceBillingPlanId("cloud")).toBe("cloud");
    expect(coerceBillingPlanId("ultra")).toBeNull();
    expect(coerceBillingPlanId(null)).toBeNull();
  });
});

describe("nextBillingPlanId", () => {
  it("propose le plan au-dessus tant qu'il en existe un", () => {
    expect(nextBillingPlanId("free")).toBe("cloud");
  });

  it("ne propose RIEN au sommet de l'échelle", () => {
    // Without it, the exhausted budget card would offer a non-existent upgrade.
    const top = BILLING_PLANS[BILLING_PLANS.length - 1];
    expect(nextBillingPlanId(top.id)).toBeNull();
  });

  it("ne propose que des plans qui donnent PLUS de budget, et qui ont les agents", () => {
    for (const plan of BILLING_PLANS) {
      const next = nextBillingPlanId(plan.id);
      if (!next) continue;
      const target = getBillingPlan(next);
      expect(target.includedUsageUsd).toBeGreaterThan(plan.includedUsageUsd);
      expect(target.allowAgents).toBe(true);
    }
  });
});

/**
 * The invariant which catches the forgotten feature by itself (MIN-185). A feature
 * outside the segment is not refused by anything: `segmentizeUsage` ignores it (the bar
 * subcounts against the total displayed) and `segmentForFeature` falls on
 * “Numo” (the history puts it under the wrong name). The two discover each other
 * on an invoice, weeks later.
 */
describe("USAGE_SEGMENTS", () => {
  it("range CHAQUE feature facturable dans exactement un segment", () => {
    for (const feature of BILLABLE_FEATURES) {
      const owners = USAGE_SEGMENTS.filter((s) =>
        (s.features as readonly string[]).includes(feature),
      );
      expect(owners.map((s) => s.id), `feature ${feature}`).toHaveLength(1);
    }
  });

  it("ne liste aucune feature qui n'existe pas", () => {
    // The opposite direction: a segment which keeps the name of a removed feature
    // would count zero forever, without anything saying so.
    for (const segment of USAGE_SEGMENTS) {
      for (const feature of segment.features) {
        expect(BILLABLE_FEATURES, `segment ${segment.id}`).toContain(feature);
      }
    }
  });

  it("donne à chaque segment sa propre couleur de barre", () => {
    const classes = USAGE_SEGMENTS.map((s) => s.barClass);
    expect(new Set(classes).size).toBe(classes.length);
  });
});

describe("structural plan limits", () => {
  it("keeps Free small and makes every paid plan unlimited", () => {
    const [free, ...paid] = BILLING_PLANS;

    expect(free).toMatchObject({
      maxProjects: 2,
      maxIssuesPerProject: 300,
      maxMembersPerProject: 3,
      allowAgents: true,
    });
    for (const plan of paid) {
      expect(plan).toMatchObject({
        maxProjects: null,
        maxIssuesPerProject: null,
        maxMembersPerProject: null,
        allowAgents: true,
      });
    }
  });
});

/**
 * MIN-348 — the storage cap is the only plan field that TypeScript
 * does not apply: the sending goes from the right browser to the bucket, and it is the
 * SQL policy that refuses it, reading `plan_storage_quotas`. Two places for
 * the same number, therefore, and only one way to keep them in agreement: compare them.
 */
describe("maxStorageBytes", () => {
  // The initial data seeded the scale; MIN-1040 added the `cloud` row.
  const cloudMigration = readMigration("20270109200139_cloud_plan.sql");
  const sql = `${readMigration(INITIAL_DATA_MIGRATION)}\n${cloudMigration}`;

  it("dit la même chose que les données initiales distribuées", () => {
    for (const plan of BILLING_PLANS) {
      const seeded = new RegExp(`'${plan.id}',\\s*(\\d+)`).exec(sql);
      expect(seeded, `le barème SQL ne connaît pas le plan ${plan.id}`).not.toBeNull();
      expect(Number(seeded![1])).toBe(plan.maxStorageBytes);
    }
  });

  it("gives a stored go or pro account the Cloud quota in SQL", () => {
    // The policy reads `effective_plan_id`, which TypeScript never calls: the
    // legacy mapping of `coerceBillingPlanId` has to exist there too.
    expect(cloudMigration).toContain(
      "case when resolved.plan_id in ('go', 'pro') then 'cloud' else resolved.plan_id end",
    );
  });

  it("monte avec le plan — un plan payant ne stocke jamais moins", () => {
    for (let i = 1; i < BILLING_PLANS.length; i++) {
      expect(BILLING_PLANS[i].maxStorageBytes).toBeGreaterThan(
        BILLING_PLANS[i - 1].maxStorageBytes
      );
    }
  });
});

describe("yearly prices", () => {
  it("counts the months a yearly subscription saves when every paid plan saves the same", () => {
    expect(annualFreeMonths(defaultPlanPrices())).toBe(2);
    expect(
      annualFreeMonths({
        free: { month: 0, year: 0 },
        cloud: { month: 24, year: 264 },
      }),
    ).toBe(1);
  });

  it("gives no month count when the yearly price is not a whole number of months saved", () => {
    // A yearly price that is not a whole number of months, or no discount.
    expect(
      annualFreeMonths({
        free: { month: 0, year: 0 },
        cloud: { month: 20, year: 212.5 },
      }),
    ).toBeNull();
    expect(
      annualFreeMonths({
        free: { month: 0, year: 0 },
        cloud: { month: 20, year: 240 },
      }),
    ).toBeNull();
  });

  it("rounds the monthly equivalent of a yearly price to the cent", () => {
    expect(annualMonthlyEquivalentEur({ month: 8, year: 80 })).toBe(6.67);
  });
});
