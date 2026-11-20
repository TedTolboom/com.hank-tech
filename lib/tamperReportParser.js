'use strict';

/**
 * Report parser for alarm_tamper from NOTIFICATION_REPORT (Home Security).
 *
 * The system parser of homey-zwavedriver needs 'Event (Parsed)'; Hank devices also report the
 * tamper event as raw Event 9, which is not in the event list of the parser.
 *
 * @param {object} report
 * @returns {boolean|null}
 */
function tamperReportParser(report) {
  const has = key => Object.prototype.hasOwnProperty.call(report, key);
  if (report && report['Notification Type'] === 'Home Security' && (has('Event (Parsed)') || has('Event'))) {
    if (report['Event (Parsed)'] === 'Tampering, Product covering removed'
        || report['Event (Parsed)'] === 'Tampering, Invalid Code'
        || report['Event (Parsed)'] === 'Tampering, Product Moved'
        || report['Event'] === 9) {
      return true;
    }
    if (report['Event (Parsed)'] === 'Event inactive' && (!has('Event Parameter')
        || report['Event Parameter'][0] === 3
        || report['Event Parameter'][0] === 4
        || report['Event Parameter'][0] === 9)) {
      return false;
    }
  }
  return null;
}

module.exports = tamperReportParser;
