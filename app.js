'use strict';

const Homey = require('homey');

class HankZwave extends Homey.App {

  async onInit() {
    this.log('Hank Z-wave app is running...');

    this.actionStartDimLevelChange = this.homey.flow
      .getActionCard('action_dim_startLevelChange')
      .registerRunListener(this._actionStartDimLevelChangeRunListener.bind(this));

    this.actionStopDimLevelChange = this.homey.flow
      .getActionCard('action_dim_stopLevelChange')
      .registerRunListener(this._actionStopDimLevelChangeRunListener.bind(this));
  }

  async _actionStartDimLevelChangeRunListener(args) {
    if (!Object.prototype.hasOwnProperty.call(args, 'direction')) throw new Error('direction_property_missing');
    const switchMultilevel = args.device.node.CommandClass.COMMAND_CLASS_SWITCH_MULTILEVEL;
    if (!switchMultilevel) throw new Error('unknown_error');

    const dimmingDuration = HankZwave.dimmingDuration(args.duration);
    args.device.log('FlowCardAction triggered to start dim level change in direction', args.direction, 'duration', dimmingDuration);

    // decreasing: Up/Down bit set (and Inc/Dec "none" from version 3); increasing: only Ignore Start Level
    const decreasingFlags = parseInt(switchMultilevel.version, 10) > 2 ? 0x68 : 0x60;
    const startLevelChangeObj = {
      Properties1: Buffer.from([args.direction === '1' ? decreasingFlags : 0x20]),
      'Start Level': 0,
      'Dimming Duration': dimmingDuration,
      'Step Size': 1,
    };

    return switchMultilevel.SWITCH_MULTILEVEL_START_LEVEL_CHANGE(startLevelChangeObj)
      .catch(err => {
        args.device.error('start dim level change failed', err);
        throw err;
      });
  }

  async _actionStopDimLevelChangeRunListener(args) {
    const switchMultilevel = args.device.node.CommandClass.COMMAND_CLASS_SWITCH_MULTILEVEL;
    if (!switchMultilevel) throw new Error('unknown_error');
    args.device.log('FlowCardAction triggered to stop dim level change');

    return switchMultilevel.SWITCH_MULTILEVEL_STOP_LEVEL_CHANGE({})
      .catch(err => {
        args.device.error('stop dim level change failed', err);
        throw err;
      });
  }

  /**
   * Z-Wave dimming duration from the duration of the flow card (ms): 0x00 instant,
   * 0x01 - 0x7F = 1 - 127 s, 0x80 - 0xFE = 1 - 127 min, 0xFF = factory default (no duration set).
   * @param {number} [durationMs]
   * @returns {number}
   */
  static dimmingDuration(durationMs) {
    if (typeof durationMs !== 'number' || Number.isNaN(durationMs) || durationMs < 0) return 0xFF;
    const seconds = Math.round(durationMs / 1000);
    if (seconds <= 127) return seconds;
    return Math.min(0x7F + Math.round(seconds / 60), 0xFE);
  }

}

module.exports = HankZwave;
