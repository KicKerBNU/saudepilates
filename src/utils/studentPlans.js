/**
 * Helpers for multi-plan enrollment (1 monthly + N on-demand).
 */

export const isOnDemandPlan = (plan) => plan?.onDemand === true;

export const resolvePrimaryPlanId = (planIds, plansById) => {
  const ids = (planIds || []).filter(Boolean);
  if (!ids.length) return null;
  const monthly = ids.find((id) => !isOnDemandPlan(plansById?.[id]));
  return monthly || ids[0];
};

export const getMonthlyEnrollment = (enrollments, plansById) => {
  const active = (enrollments || []).filter((e) => e.status === 'active');
  return active.find((e) => !isOnDemandPlan(plansById?.[e.planId] || e.plan)) || null;
};

export const getOnDemandEnrollments = (enrollments, plansById) => {
  const active = (enrollments || []).filter((e) => e.status === 'active');
  return active.filter((e) => isOnDemandPlan(plansById?.[e.planId] || e.plan));
};

export const studentHasMonthlyPlan = (student) => {
  if (student?.monthlyPlan) return true;
  if (Array.isArray(student?.plans) && student.plans.some((p) => p && !isOnDemandPlan(p))) return true;
  if (student?.plan && !isOnDemandPlan(student.plan)) return true;
  return false;
};

export const studentHasOnDemandPlan = (student) => {
  if (Array.isArray(student?.onDemandPlans) && student.onDemandPlans.length) return true;
  if (Array.isArray(student?.plans) && student.plans.some((p) => isOnDemandPlan(p))) return true;
  if (isOnDemandPlan(student?.plan)) return true;
  return false;
};

export const getStudentMonthlyPlan = (student) => {
  if (student?.monthlyPlan) return student.monthlyPlan;
  if (Array.isArray(student?.plans)) {
    const monthly = student.plans.find((p) => p && !isOnDemandPlan(p));
    if (monthly) return monthly;
  }
  if (student?.plan && !isOnDemandPlan(student.plan)) return student.plan;
  return null;
};

export const getStudentOnDemandPlans = (student) => {
  if (Array.isArray(student?.onDemandPlans) && student.onDemandPlans.length) {
    return student.onDemandPlans;
  }
  if (Array.isArray(student?.plans)) {
    return student.plans.filter((p) => isOnDemandPlan(p));
  }
  if (isOnDemandPlan(student?.plan)) return [student.plan];
  return [];
};

/** Short label for lists: "Mensal: X · Avulsos: A, B" */
export const formatStudentPlansLabel = (student, {
  monthlyPrefix = 'Monthly',
  onDemandPrefix = 'On demand',
  noPlan = 'No plan',
  perWeekSuffix = '/week'
} = {}) => {
  const monthly = getStudentMonthlyPlan(student);
  const onDemand = getStudentOnDemandPlans(student);
  const parts = [];
  if (monthly) {
    const sessions = monthly.sessionsPerWeek
      ? ` (${monthly.sessionsPerWeek}${perWeekSuffix})`
      : '';
    parts.push(`${monthlyPrefix}: ${monthly.title}${sessions}`);
  }
  if (onDemand.length) {
    parts.push(`${onDemandPrefix}: ${onDemand.map((p) => p.title).filter(Boolean).join(', ')}`);
  }
  return parts.length ? parts.join(' · ') : noPlan;
};

/** Enrich a raw student user doc with plan joins from enrollments + plansMap. */
export const enrichStudentWithPlans = (student, enrollments, plansMap) => {
  const activeEnrollments = (enrollments || []).filter((e) => e.status === 'active');
  const enrollmentPlanIds = activeEnrollments.map((e) => e.planId).filter(Boolean);

  // Legacy fallback: only users.planId
  const planIds = enrollmentPlanIds.length
    ? enrollmentPlanIds
    : (student.planId ? [student.planId] : []);

  const plans = planIds
    .map((id) => plansMap[id] || null)
    .filter(Boolean);

  const monthlyPlan = plans.find((p) => !isOnDemandPlan(p)) || null;
  const onDemandPlans = plans.filter((p) => isOnDemandPlan(p));
  const primaryPlanId = resolvePrimaryPlanId(planIds, plansMap)
    || student.planId
    || null;
  const plan = primaryPlanId ? (plansMap[primaryPlanId] || null) : null;

  const studentPlans = activeEnrollments.map((e) => ({
    ...e,
    plan: plansMap[e.planId] || null
  }));

  return {
    ...student,
    planId: primaryPlanId || student.planId || null,
    plan,
    plans,
    monthlyPlan,
    onDemandPlans,
    studentPlans,
    hasMonthlyPlan: !!monthlyPlan,
    hasOnDemandPlan: onDemandPlans.length > 0
  };
};
