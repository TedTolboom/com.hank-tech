'use strict';

const { ZwaveLightDevice } = require('homey-zwavedriver');

class ColorBulbRGB01 extends ZwaveLightDevice {

  async onNodeInit() {
    await super.onNodeInit();

    // enable debugging
    // this.enableDebug();

    // print the node's info to the console
    // this.printNode();

    // register a report listener
    this.registerReportListener('BASIC', 'BASIC_REPORT', (rawReport, parsedReport) => {
      if (rawReport && Object.prototype.hasOwnProperty.call(rawReport, 'Value')) {
        if (this.hasCapability('onoff')) this.setCapabilityValue('onoff', rawReport.Value > 0).catch(err => this.error('onoff', err));
        if (this.hasCapability('dim')) this.setCapabilityValue('dim', rawReport.Value > 99 ? 1 : rawReport.Value / 99).catch(err => this.error('dim', err));
      }
    });
  }

}

module.exports = ColorBulbRGB01;
