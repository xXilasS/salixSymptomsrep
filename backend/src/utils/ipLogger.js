/**
 * IP Address Logger Utility
 *
 * This utility logs IP addresses, timestamps, and user agents to a markdown file
 * when users log in to the application.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

// Path to the IP addresses log file
const logFilePath = path.join(__dirname, '../../../logs/ip-addresses.md');

// Ensure the log file exists with proper headers
const initLogFile = () => {
  if (!fs.existsSync(path.dirname(logFilePath))) {
    fs.mkdirSync(path.dirname(logFilePath), { recursive: true });
  }

  if (!fs.existsSync(logFilePath)) {
    const header = '# IP Address Log\n\nThis file contains a log of IP addresses that have accessed the application.\n\n| Date | IP Address | User Agent | Username |\n|------|------------|------------|----------|\n';
    fs.writeFileSync(logFilePath, header, 'utf8');
    console.log(`Created IP address log file at ${logFilePath}`);
  }
};

/**
 * Log an IP address to the markdown file
 *
 * @param {string} ipAddress - The IP address to log
 * @param {string} userAgent - The user agent string
 * @param {string} username - The username of the logged-in user
 */
const logIpAddress = (ipAddress, userAgent, username) => {
  try {
    // Initialize the log file if it doesn't exist
    initLogFile();

    // Format the current date and time
    const formattedDate = new Date().toLocaleString();

    // Sanitize inputs to prevent markdown table breakage
    const sanitizedIp = ipAddress ? ipAddress.replace(/\|/g, '\\|') : 'Unknown';
    const sanitizedUserAgent = userAgent ? userAgent.replace(/\|/g, '\\|') : 'Unknown';
    const sanitizedUsername = username ? username.replace(/\|/g, '\\|') : 'Unknown';

    // Create the log entry
    const logEntry = `| ${formattedDate} | ${sanitizedIp} | ${sanitizedUserAgent} | ${sanitizedUsername} |\n`;

    // Append to the log file
    fs.appendFileSync(logFilePath, logEntry, 'utf8');

    console.log(`Logged IP address: ${ipAddress}`);
    return true;
  } catch (error) {
    console.error('Error logging IP address:', error);
    return false;
  }
};

/**
 * Get the server's own IP addresses
 *
 * @returns {Array} Array of IP addresses
 */
const getServerIpAddresses = () => {
  const networkInterfaces = os.networkInterfaces();
  const ipAddresses = [];

  Object.keys(networkInterfaces).forEach(interfaceName => {
    const interfaces = networkInterfaces[interfaceName];
    interfaces.forEach(iface => {
      // Skip internal/loopback interfaces
      if (!iface.internal) {
        ipAddresses.push({
          interface: interfaceName,
          family: iface.family,
          address: iface.address
        });
      }
    });
  });

  return ipAddresses;
};

module.exports = {
  logIpAddress,
  getServerIpAddresses
};
