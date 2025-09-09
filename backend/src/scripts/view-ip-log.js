/**
 * IP Address Log Viewer
 *
 * This script displays the contents of the IP address log file.
 */

const fs = require('fs');
const path = require('path');

// Path to the IP addresses log file
const logFilePath = path.join(__dirname, '../../../logs/ip-addresses.md');

// Check if the log file exists
const viewIpLog = () => {
  if (!fs.existsSync(logFilePath)) {
    console.log('IP address log file does not exist yet.');
    console.log(`Expected location: ${logFilePath}`);
    console.log('The log file will be created when a user logs in.');
    return;
  }

  // Read and display the log file
  try {
    const logContent = fs.readFileSync(logFilePath, 'utf8');
    console.log('IP Address Log:');
    console.log('==============');
    console.log(logContent);
  } catch (error) {
    console.error('Error reading IP address log file:', error);
  }
};

viewIpLog();
