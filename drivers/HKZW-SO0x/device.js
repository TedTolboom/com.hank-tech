'use strict';

const { ZwaveDevice } = require('homey-zwavedriver');

class SmartPlugSO0x extends ZwaveDevice {

  async onNodeInit() {
    // enable debugging
    // this.enableDebug();

    // print the node's info to the console
    // this.printNode();

    // register capabilities for this device
    this.registerCapability('onoff', 'BASIC');
    this.registerCapability('meter_power', 'METER');
    this.registerCapability('measure_power', 'METER');
    this.registerCapability('measure_current', 'METER');
    this.registerCapability('measure_voltage', 'METER');

    // define FlowCardAction to reset meter_power
    const resetMeterRunListener = async args => {
      const result = await args.device.node.CommandClass.COMMAND_CLASS_METER.METER_RESET({});
      if (result !== 'TRANSMIT_COMPLETE_OK') throw new Error(result);
    };

    this.homey.flow
      .getActionCard('SO0x_reset_meter')
      .registerRunListener(resetMeterRunListener);
  }

}

module.exports = SmartPlugSO0x;
