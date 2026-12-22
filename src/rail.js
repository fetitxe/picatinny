import { section, toMM, SCALE, ticks, minFeature } from './reference.js';
import { endRules } from './ends.js';
import { lugBase,stripGrowth } from './lugs.js';
import { tubeDimensions } from './tube.js';
export { ticks, minFeature };

export const limits = Object.freeze({ count: 64, end: 100, thickness: 50, rise: 50, growth: 100 });
export const rule = Object.freeze({ first: section.pitch, pitch: section.pitch, max: limits.count });
export const blank = () => ({
  driver: 'count', value: '6',
  left: 'none', leftLength: '5', leftRise: '2',
  right: 'none', rightLength: '5', rightRise: '2',
  base: 'minimal', thickness: '3', width: '26', independent: false,
  negative: '5.1641', positive: '5.1641',
});

export function countOf(input) {
  const text = String(input).trim();
  return /^-?[0-9]{1,6}$/.test(text) ? Number(text) : null;
}

export function lengthPlan(driver, input, { first, pitch, max } = rule) {
  const byCount = driver === 'count';
  const n = byCount ? countOf(input) : ticks(input);
  if (n === null) return { error: byCount ? 'integer' : 'decimal' };
  const count = byCount ? n : 1 + Math.floor((n - first)/pitch);
  if (count < 1 || count > max) return { error: byCount ? 'countRange' : 'lengthRange' };
  const minimum = first + (count-1)*pitch;
  const length = byCount ? minimum : n;
  return { length, count, minimum, extra: (length-minimum)/2 };
}

// Keep the original value throughout the edit, including temporary empty fields.
export function editBody(previous, driver, text) {
  const plan = lengthPlan(previous.driver, previous.value);
  if (driver === 'count' && !plan.error && countOf(text) === plan.count) return previous;
  return { ...previous, driver, value: text };
}

const decimalFields = ['leftLength','rightLength','leftRise','rightRise','thickness','width','negative','positive'];
export function normalize(draft) {
  const rail = { ...draft };
  for (const key of decimalFields.concat('value')) {
    const count = key === 'value' && rail.driver === 'count';
    const value = count ? countOf(rail[key]) : ticks(rail[key]);
    if (value === null) return null;
    rail[key] = String(count ? value : toMM(value));
  }
  return rail;
}

/** Separate text errors from representable geometric conflicts. Lengths returned in mm. */
export function resolveRail(input) {
  const errors = [];
  function issue(field, code, min, max) { errors.push({ field, code, min, max }); }
  if (!['length','count'].includes(input.driver) || !['minimal','expanded','lugs'].includes(input.base) ||
      typeof input.independent !== 'boolean' || !['left','right'].every(k => ['none','free','stop'].includes(input[k]) &&
        [undefined,'smooth'].includes(input[k+'Profile'])))
    throw new Error('invalidFile');
  const plan = lengthPlan(input.driver, input.value);
  if (plan.error) issue(input.driver, plan.error, toMM(rule.first), toMM(rule.first+rule.max*rule.pitch-1));
  function measure(key, maximum, minimum = minFeature, allowZero = false) {
    const n = ticks(input[key]);
    if (n === null) issue(key,'decimal');
    else if (!(allowZero && n === 0) && (n < Math.round(minimum*SCALE) || n > Math.round(maximum*SCALE)))
      issue(key, allowZero ? 'offsetRange' : 'range', minimum, maximum);
    return n;
  }
  const ends = ['left','right'].map(key => {
    const kind = input[key];
    const smooth = kind!=='none' && input[key+'Profile']==='smooth';
    const length = kind === 'none' ? 0 : measure(key+'Length', limits.end,smooth?endRules.minimum:minFeature);
    const rise = kind === 'stop' ? measure(key+'Rise', limits.rise) : 0;
    return { kind, length: toMM(length), rise: toMM(rise), ...(smooth?{smooth:true}:{}) };
  });
  const thickness = measure('thickness', limits.thickness);
  const neck = section.neck;
  const growth = stripGrowth(input);
  const [negative,positive] = growth;
  if (input.base==='expanded' || (input.base==='lugs' && input.lugs?.expanded)) {
    if (input.independent) {
      measure('negative',limits.growth,minFeature,true);
      measure('positive',limits.growth,minFeature,true);
      if (negative === 0 && positive === 0) issue('negative','noGrowth');
    } else {
      measure('width',toMM(neck)+2*limits.growth,toMM(neck)+2*minFeature);
    }
  }
  // An incomplete field still needs a way back when its option is collapsed.
  for (const key of decimalFields) {
    if (ticks(input[key])===null && !errors.some(e=>e.field===key)) issue(key,'decimal');
  }
  const lugs = input.base==='lugs' ? lugBase(input.lugs,plan.length,errors,growth) : null;
  if (errors.length) return { errors, plan };
  const [left,right] = ends;
  const length = toMM(plan.length);
  const centers = Array.from({length:plan.count}, (_,i) => toMM((2*i+1-plan.count)*rule.pitch/2));
  const spec = { length, left, right, centers, extra: toMM(plan.extra),
    total: toMM(plan.length+ticks(left.length)+ticks(right.length)),
    base: lugs ? {...lugs,thickness:toMM(thickness)} : { min: toMM(-neck/2-negative), max: toMM(neck/2+positive),
      width: toMM(neck+negative+positive), thickness: toMM(thickness) } };
  if (input.tube) tubeDimensions(input.tube,spec,errors);
  return errors.length ? {errors,plan} : { errors, plan, spec };
}
