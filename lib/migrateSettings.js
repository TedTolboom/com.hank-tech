'use strict';

/**
 * One-time migration of settings that an earlier app version wrote to the wrong configuration
 * parameter (see docs/developmentRoadmap.md, release 1).
 *
 * 1. Copies the stored values of removed setting ids to their new ids. This runs once per device,
 *    so a value the user changes afterwards is never overwritten.
 * 2. Writes the given settings to the device. On a sleeping battery device homey-zwavedriver
 *    queues the command until the next wake-up. When a write fails, the flag stays unset and the
 *    writes are repeated at the next start of the app.
 *
 * @param {ZwaveDevice} device
 * @param {object} options
 * @param {string} options.flag - store key that marks the migration as done
 * @param {Object<string, {id: string, convert?: Function}>} [options.copy] - old id → new setting
 * @param {Array<{id: string, value?: any}>} [options.write] - settings to write; without a value
 *   the current setting value is written
 */
async function migrateSettings(device, { flag, copy = {}, write = [] }) {
  if (device.getStoreValue(flag) === true) return;

  const copyFlag = `${flag}_copied`;
  if (device.getStoreValue(copyFlag) !== true) {
    const settings = device.getSettings();
    const newValues = {};
    for (const [oldId, { id, convert }] of Object.entries(copy)) {
      if (Object.prototype.hasOwnProperty.call(settings, oldId) && settings[oldId] !== null) {
        newValues[id] = typeof convert === 'function' ? convert(settings[oldId]) : settings[oldId];
        device.log(`${flag}: ${oldId} = ${settings[oldId]} -> ${id} = ${newValues[id]}`);
      } else {
        device.log(`${flag}: no stored value for ${oldId}, ${id} keeps ${settings[id]}`);
      }
    }
    if (Object.keys(newValues).length > 0) await device.setSettings(newValues);
    await device.setStoreValue(copyFlag, true);
  }

  for (const { id, value } of write) {
    const newValue = typeof value === 'undefined' ? device.getSetting(id) : value;
    await device.configurationSet({ id }, newValue);
    device.log(`${flag}: wrote ${id} = ${newValue}`);
  }

  await device.setStoreValue(flag, true);
  device.log(`${flag}: done`);
}

module.exports = migrateSettings;
