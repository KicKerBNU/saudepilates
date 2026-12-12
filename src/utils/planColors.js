export const PLAN_COLORS = [
  '#4f46e5',
  '#0284c7',
  '#0f766e',
  '#16a34a',
  '#ca8a04',
  '#ea580c',
  '#e11d48',
  '#9333ea',
  '#db2777',
  '#475569'
];

function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

function hslToHex(hue, saturation, lightness) {
  const s = saturation / 100;
  const l = lightness / 100;
  const a = s * Math.min(l, 1 - l);
  const channel = (n) => {
    const k = (n + hue / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

function generatedPlanColor(index) {
  if (index < PLAN_COLORS.length) return PLAN_COLORS[index];
  const extra = index - PLAN_COLORS.length;
  const hue = Math.round((extra * 137.508) % 360);
  const saturation = 58 + (extra % 3) * 8;
  const lightness = 42 + (extra % 2) * 8;
  return hslToHex(hue, saturation, lightness);
}

function plansInStableOrder(plans) {
  return [...plans].sort((a, b) => {
    const aKey = `${a.createdAt || ''}|${a.id || ''}`;
    const bKey = `${b.createdAt || ''}|${b.id || ''}`;
    return aKey.localeCompare(bKey);
  });
}

export function colorsByPlanId(plans = []) {
  const assigned = {};
  const used = new Set();

  plansInStableOrder(plans).forEach((plan, index) => {
    if (!plan?.id) return;
    const saved = isHexColor(plan.color) ? plan.color.trim().toLowerCase() : '';
    if (saved && !used.has(saved)) {
      assigned[plan.id] = saved;
      used.add(saved);
      return;
    }

    let color = generatedPlanColor(index);
    let hop = 0;
    while (used.has(color)) {
      hop += 1;
      color = generatedPlanColor(index + hop);
    }
    assigned[plan.id] = color;
    used.add(color);
  });

  return assigned;
}

export function colorForPlan(plan, plans = []) {
  if (plans.length && plan?.id && plans.some(item => item.id === plan.id)) {
    return colorsByPlanId(plans)[plan.id];
  }
  if (isHexColor(plan?.color)) return plan.color.trim().toLowerCase();
  return plans.length ? nextDefaultPlanColor(plans) : PLAN_COLORS[0];
}

export function nextDefaultPlanColor(plans = []) {
  const used = new Set(Object.values(colorsByPlanId(plans)));
  let index = 0;
  let color = generatedPlanColor(index);
  while (used.has(color)) {
    index += 1;
    color = generatedPlanColor(index);
  }
  return color;
}

export function planCardStyle(hex) {
  return {
    backgroundColor: hexToRgba(hex, 0.16),
    borderLeftColor: hex
  };
}

function hexToRgba(hex, alpha) {
  const value = parseInt(hex.slice(1), 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
