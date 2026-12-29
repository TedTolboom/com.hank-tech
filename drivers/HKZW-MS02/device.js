'use strict';

const { ZwaveDevice } = require('homey-zwavedriver');
const tamperReportParser = require('../../lib/tamperReportParser');

class MotionSensorMS02 extends ZwaveDevice {

  async onNodeInit() {
    // enable debugging
    // this.enableDebug();

    // print the node's info to the console
    // this.printNode();

    // register device capabilities
    this.registerCapability('alarm_motion', 'NOTIFICATION');
    this.registerCapability('alarm_tamper', 'NOTIFICATION', {
      report: 'NOTIFICATION_REPORT',
      reportParser: tamperReportParser,
    });
    this.registerCapability('alarm_battery', 'BATTERY');
    this.registerCapability('measure_battery', 'BATTERY');
  }

}

module.exports = MotionSensorMS02;
