// ReferenceProfile v1 feature shape from shared/contracts/v1/reference-profile.schema.json.
// This preflight runs before any model request and rejects unreviewed metadata.
const required = ['difficultyDistribution', 'skills', 'mechanisms', 'answerFormats', 'visualElements'];
const allowed = new Set([...required, 'featureDistributions']);
const distributionFields = ['skills', 'mechanisms', 'answerFormats', 'visualElements'];
const difficulties = ['easy', 'medium', 'hard'];
const object = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value);
// Invisible formatting and direction-control marks must not alter approved labels.
// Keep ordinary accented labels; reject default-ignorables, DEL and C1 controls.
const hidden = /\p{Default_Ignorable_Code_Point}/u;
const label = value => typeof value === 'string' && value.trim().length > 0 &&
  value.length <= 128 && !/[\x00-\x1f\x7f-\x9f]/.test(value) && !hidden.test(value);
// Treat case, spacing and Unicode compatibility aliases as a single label.
// Exact label-to-weight matching still applies to preserve stored profiles.
const canonicalLabel = value => value.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu, ' ');
const uniqueLabels = list => new Set(list.map(canonicalLabel)).size === list.length;
const ratioMap = value => object(value) && Object.entries(value).every(([key, weight]) =>
  label(key) && typeof weight === 'number' && Number.isFinite(weight) &&
  weight >= 0 && weight <= 1);
const hasMatchingLabels = (list, distribution) =>
  uniqueLabels(list) &&
  Object.keys(distribution).length === list.length &&
  list.every(key => Object.hasOwn(distribution, key));
// WP-05 assigns exactly one answer format to each source question. Other
// feature families are multi-label and their weights need not sum to one.
// The source importer rounds each weight to six decimal places.
const hasExclusiveAnswerFormatMass = distribution => {
  const weights = Object.values(distribution);
  return weights.length > 0 &&
    Math.abs(weights.reduce((sum, weight) => sum + weight, 0) - 1) <=
      (weights.length + 1) * 0.0000005;
};

/** Validate the public, approved abstract profile's v1 feature family. */
export function hasValidReferenceFeatures(features) {
  if (!object(features) || Object.keys(features).some(key => !allowed.has(key)) ||
      required.some(key => !Object.hasOwn(features, key)) ||
      !ratioMap(features.difficultyDistribution) ||
      !hasMatchingLabels(difficulties, features.difficultyDistribution) ||
      Math.abs(difficulties.reduce((sum, key) =>
        sum + features.difficultyDistribution[key], 0) - 1) > 0.000002) return false;
  for (const field of distributionFields) {
    if (!Array.isArray(features[field]) || !features[field].every(label) ||
        !uniqueLabels(features[field])) return false;
  }
  if (Object.hasOwn(features, 'featureDistributions')) {
    const distributions = features.featureDistributions;
    if (!object(distributions) ||
        Object.keys(distributions).length !== distributionFields.length ||
        distributionFields.some(field => !Object.hasOwn(distributions, field) ||
          !ratioMap(distributions[field]) ||
          !hasMatchingLabels(features[field], distributions[field])) ||
        !hasExclusiveAnswerFormatMass(distributions.answerFormats)) return false;
  }
  return true;
}
