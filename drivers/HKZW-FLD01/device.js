'use strict';

const { ZwaveDevice } = require('homey-zwavedriver');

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
      // temp hardcoding the report parser due to missing Event 9 in events.json
      reportParser: report => {
        if (report && report['Notification Type'] === 'Home Security' && (Object.prototype.hasOwnProperty.call(report, 'Event (Parsed)') || Object.prototype.hasOwnProperty.call(report, 'Event'))) {
          if (report['Event (Parsed)'] === 'Tampering, Product covering removed'
              || report['Event (Parsed)'] === 'Tampering, Invalid Code'
              || report['Event (Parsed)'] === 'Tampering, Product Moved'
              || report['Event'] === 9) {
            return true;
          }
          if (report['Event (Parsed)'] === 'Event inactive' && (!Object.prototype.hasOwnProperty.call(report, 'Event Parameter')
              || report['Event Parameter'][0] === 3
              || report['Event Parameter'][0] === 4
              || report['Event Parameter'][0] === 9)) {
            return false;
          }
        }
        return null;
      },
    });
    this.registerCapability('measure_temperature', 'SENSOR_MULTILEVEL');
    this.registerCapability('alarm_battery', 'BATTERY');
    this.registerCapability('measure_battery', 'BATTERY');

    // the temperature alarm thresholds are sent in 0.1 °C (parameters 20 and 22)
    this.registerSetting('high_temperature_alarm_value', value => Math.round(value * 10));
    this.registerSetting('low_temperature_alarm_value', value => Math.round(value * 10));
  }

}

module.exports = FloodSensorFLD01;
