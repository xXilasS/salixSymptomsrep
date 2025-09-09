# IP Address Logging

This directory contains logs of IP addresses that have accessed the application.

## IP Address Log File

The IP address log file (`ip-addresses.md`) is a markdown file that contains a table with the following columns:

- **Date**: The date and time when the user logged in
- **IP Address**: The IP address of the user
- **User Agent**: The user agent string from the browser or client
- **Username**: The name or email of the user who logged in

## Viewing the Log File

You can view the IP address log file in several ways:

1. **Using the view-ip-log.sh script**:
   ```bash
   ./view-ip-log.sh
   ```

2. **Directly opening the file**:
   ```bash
   cat logs/ip-addresses.md
   ```

3. **Using a text editor**:
   ```bash
   nano logs/ip-addresses.md
   ```

4. **Using a markdown viewer**:
   You can open the file in any markdown viewer or editor to see a formatted table.

## How IP Addresses Are Logged

IP addresses are logged when users successfully log in to the application. The logging happens in the authentication controller and includes:

- The IP address (including proxied IPs via X-Forwarded-For header)
- The user agent string from the browser
- The username of the logged-in user
- The timestamp of the login

## Privacy Considerations

Please note that IP address logging may be subject to privacy regulations such as GDPR. Make sure to:

1. Include information about IP logging in your privacy policy
2. Implement appropriate data retention policies
3. Secure access to the log files
4. Consider anonymizing IP addresses if required by applicable regulations

## Log Rotation

Currently, the IP address log file grows indefinitely. You may want to implement log rotation to manage the file size over time.