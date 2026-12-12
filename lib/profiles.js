/**
 * Profiles named by `paths.profile`.
 *
 * The value is a comma-separated list because `04-gera-settings.mjs` applies the
 * generated block to every profile it is handed, and a profile left out of the
 * list keeps serving the previous catalog in silence until someone runs the
 * script by hand. That is what happened to `headless`, the profile the harness
 * check drives.
 *
 * Only the first name is read and compared: every named profile is supposed to
 * carry the same block, so reading one is enough, and a combined view would
 * hide the one that fell behind.
 */

/** Profile assumed when the field is empty or unset. */
export const DEFAULT_PROFILE = 'web';

/**
 * Normalize the configured profile list.
 *
 * @param {unknown} value Raw `paths.profile`.
 * @returns {string[]} At least one profile name, trimmed, no empties.
 */
export function profileList(value) {
  const names = String(value ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name.length > 0);
  return names.length > 0 ? names : [DEFAULT_PROFILE];
}

/**
 * The profile the panel reads and the plugin compares.
 *
 * @param {unknown} value Raw `paths.profile`.
 * @returns {string} First configured profile name.
 */
export function primaryProfile(value) {
  return profileList(value)[0];
}
