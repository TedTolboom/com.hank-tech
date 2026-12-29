'use strict';

const { ZwaveDevice } = require('homey-zwavedriver');
const tamperReportParser = require('../../lib/tamperReportParser');
const migrateSettings = require('../../lib/migrateSettings');

class FloodSensorFLD01 extends ZwaveDevice {

  async onNodeInit() {
    // enable debugging
    // this.enableDebug();

    // print the node's info to the console
    // this.printNode();

    // register device capabilities
    this.registerCapability('alarm_water', 'NOTIFICATION');
    this.registerCapability('alarm_heat', 'NOTIFICATION');
    this.registerCapability('alarm_tamper', 'NOTIFICATION', {
      report: 'NOTIFICATION_REPORT',
      reportParser: tamperReportParser,
    });
    this.registerCapability('measure_temperature', 'SENSOR_MULTILEVEL');
    this.registerCapability('alarm_battery', 'BATTERY');
    this.registerCapability('measure_battery', 'BATTERY');

    // the temperature alarm thresholds are sent in 0.1 °C (parameters 20 and 22)
    this.registerSetting('high_temperature_alarm_value', value => Math.round(value * 10));
    this.registerSetting('low_temperature_alarm_value', value => Math.round(value * 10));

    // v1.3.x wrote the thresholds to parameter 19 / 20 and a report interval to parameter 17
    migrateSettings(this, {
      flag: 'migration_1_4_0',
      copy: {
        temperature_alarm_high: { id: 'high_temperature_alarm_value' },
        temperature_alarm_low: { id: 'low_temperature_alarm_value' },
      },
      write: [
        { id: 'flooding_alarm' },
        { id: 'temperature_interval' },
        { id: 'high_temperature_alarm_value' },
        { id: 'low_temperature_alarm_value' },
      ],
    }).catch(err => this.error('migration_1_4_0 failed, retried at the next start', err));
  }

}

module.exports = FloodSensorFLD01;
