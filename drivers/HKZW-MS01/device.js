'use strict';

const { ZwaveDevice } = require('homey-zwavedriver');
const tamperReportParser = require('../../lib/tamperReportParser');

class MultiSensorMS01 extends ZwaveDevice {

  async onNodeInit() {
    // enable debugging
    // this.enableDebug();

    // print the node's info to the console
    // this.printNode();

    // register device capabilities
    this.registerCapability('alarm_motion', 'NOTIFICATION');
    this.registerCapability('measure_luminance', 'SENSOR_MULTILEVEL');
    this.registerCapability('measure_temperature', 'SENSOR_MULTILEVEL');
    this.registerCapability('measure_humidity', 'SENSOR_MULTILEVEL');
    // SENSOR_MULTILEVEL has no alarm_tamper parser: the tamper event comes as a Home Security notification
    this.registerCapability('alarm_tamper', 'NOTIFICATION', {
      report: 'NOTIFICATION_REPORT',
      reportParser: tamperReportParser,
    });
    this.registerCapability('alarm_battery', 'BATTERY');
    this.registerCapability('measure_battery', 'BATTERY');
  }

}

module.exports = MultiSensorMS01;
