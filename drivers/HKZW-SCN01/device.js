'use strict';

const { ZwaveDevice } = require('homey-zwavedriver');
const migrateSettings = require('../../lib/migrateSettings');

class SceneControllerSCN01 extends ZwaveDevice {

  async onNodeInit() {
    // enable debugging
    // this.enableDebug();

    // print the node's info to the console
    // this.printNode();

    // register device capabilities
    this.registerCapability('alarm_battery', 'BATTERY');
    this.registerCapability('measure_battery', 'BATTERY');

    // v1.3.x wrote 1 (locked) to parameter 254 when the old setting was saved
    migrateSettings(this, {
      flag: 'migration_1_4_0',
      write: [{ id: 'lock_configuration', value: false }],
    }).catch(err => this.error('migration_1_4_0 failed, retried at the next start', err));

    // define and register FlowCardTriggers
    const triggerSceneSCN01 = this.homey.flow
      .getDeviceTriggerCard('SCN01_scene')
      .registerRunListener((args, state) => {
        this.log(args, state);
        return Promise.resolve(args.button === state.button && args.scene === state.scene);
      });

    const triggerButton = this.homey.flow
      .getDeviceTriggerCard('SCN_button');

    // register a report listener (SDK2 style not yet operational)
    this.registerReportListener('CENTRAL_SCENE', 'CENTRAL_SCENE_NOTIFICATION', (rawReport, parsedReport) => {
      this.log('registerReportListener', rawReport, parsedReport);
      if (Object.prototype.hasOwnProperty.call(rawReport, 'Properties1')
          && Object.prototype.hasOwnProperty.call(rawReport.Properties1, 'Key Attributes')
          && Object.prototype.hasOwnProperty.call(rawReport, 'Scene Number')
          && Object.prototype.hasOwnProperty.call(rawReport, 'Sequence Number')) {
        const remoteValue = {
          button: rawReport['Scene Number'].toString(),
          scene: rawReport.Properties1['Key Attributes'],
        };
        this.log('Triggering sequence:', rawReport['Sequence Number'], 'remoteValue', remoteValue);
        // Trigger the trigger card with 2 dropdown options
        triggerSceneSCN01.trigger(this, null, remoteValue)
          .catch(err => this.error('SCN01_scene trigger failed', err));
        // Trigger the trigger card with tokens
        triggerButton.trigger(this, remoteValue, null)
          .catch(err => this.error('SCN_button trigger failed', err));
      }
    });
  }

  /**
   * The app card "The battery alarm turned on" (battery_alarm) duplicates the system card of
   * alarm_battery and was never triggered. It is deprecated, but triggered here so existing flows run.
   */
  async setCapabilityValue(capabilityId, value) {
    const previous = this.getCapabilityValue(capabilityId);
    await super.setCapabilityValue(capabilityId, value);
    if (capabilityId === 'alarm_battery' && value === true && previous !== true) {
      this.homey.flow.getDeviceTriggerCard('battery_alarm').trigger(this)
        .catch(err => this.error('battery_alarm trigger failed', err));
    }
  }

}

module.exports = SceneControllerSCN01;
