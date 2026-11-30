/**
 * 010 — put the demo account on the Cloud plan.
 *
 * Why: the demo world shows three people assigned on the boards and already
 * has two projects, which is the exact ceiling of the Free plan. Cloud lifts
 * the project, issue and guest limits.
 *
 * How, and this is the important point: the script writes ONLY
 * `admin_override_plan_id`, the column the schema provides for offering a plan
 * to a tester, which takes priority over Stripe in
 * `resolvePlanFromBillingAccount`. No Stripe customer, subscription, payment
 * or webhook is created. The `stripe_*` columns stay empty.
 *
 * Idempotent: if the override is already set, the script changes nothing. An
 * override left on `go` or `pro` (the two plans Cloud replaced, MIN-1040) is
 * rewritten to `cloud`.
 *
 *   node captures/world/seed/010-plan-cloud.mjs --dry-run
 *   node captures/world/seed/010-plan-cloud.mjs
 */
import { openDemoWorld, createPlan } from "../../lib/guards.mjs";
import { resolvePeople, PEOPLE } from "./_people.mjs";

const DRY_RUN = process.argv.includes("--dry-run");

const PLAN_ID = "cloud";
const NOTE = "Compte de démo des captures (captures/) — accès agents et pull requests. Aucun abonnement Stripe.";

async function main() {
  if (DRY_RUN) {
    console.log("Ce que ce script ferait (rien n'est écrit) :\n");
    console.log(`  • Passer le compte de Camille Roy en plan « ${PLAN_ID} »`);
    console.log("      par l'override administrateur, pas par un abonnement");
    console.log("      → débloque les écrans Agents et Pull Requests");
    console.log("      → aucune donnée Stripe créée ni modifiée");
    return;
  }

  const world = await openDemoWorld();
  const people = resolvePeople(world);

  const { data: existing, error } = await world.admin
    .from("billing_accounts")
    .select("user_id, admin_override_plan_id, stripe_customer_id, stripe_subscription_id")
    .eq("user_id", people.camille)
    .maybeSingle();
  if (error) throw new Error(`captures: lecture du compte de facturation — ${error.message}`);

  if (existing?.admin_override_plan_id === PLAN_ID) {
    console.log(`  → Camille est déjà en plan « ${PLAN_ID} », rien à faire`);
    return;
  }

  const plan = createPlan(world);
  if (existing) {
    plan.update(
      "billing_accounts",
      { user_id: people.camille },
      { admin_override_plan_id: PLAN_ID, admin_override_note: NOTE },
      `plan de Camille → ${PLAN_ID}`,
    );
  } else {
    plan.insert(
      "billing_accounts",
      [{
        user_id: people.camille,
        email: PEOPLE.camille,
        admin_override_plan_id: PLAN_ID,
        admin_override_note: NOTE,
      }],
      "compte de facturation",
    );
  }
  console.log(plan.describe());
  await plan.apply({ confirmed: true });

  // Control: the override is set, and NOTHING of Stripe has been touched.
  const { data: after } = await world.admin
    .from("billing_accounts")
    .select("admin_override_plan_id, stripe_customer_id, stripe_subscription_id, stripe_plan_id, stripe_subscription_status")
    .eq("user_id", people.camille)
    .maybeSingle();

  const stripeTouched = [
    after?.stripe_customer_id,
    after?.stripe_subscription_id,
    after?.stripe_plan_id,
    after?.stripe_subscription_status,
  ].filter(Boolean);

  console.log(`  → plan résolu : ${after?.admin_override_plan_id} (override administrateur)`);
  console.log(
    stripeTouched.length === 0
      ? "  → colonnes Stripe : toutes nulles, comme attendu"
      : `  → ATTENTION : des colonnes Stripe sont renseignées (${stripeTouched.join(", ")})`,
  );
  if (stripeTouched.length > 0) {
    throw new Error("captures: l'override ne doit toucher aucune donnée Stripe.");
  }
}

await main();
