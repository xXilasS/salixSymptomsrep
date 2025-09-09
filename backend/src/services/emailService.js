/**
 * EMAIL SERVICE - Enterprise Email Notifications
 * Handles: SOP notifications, user alerts, reports, system messages
 */

const nodemailer = require('nodemailer');
const Notification = require('../models/Notification');

class EmailService {
  constructor() {
    this.transporter = null;
    this.isConfigured = false;
    this.init();
  }

  /**
   * Initialize email transporter
   */
  async init() {
    try {
      // Configure based on environment
      if (process.env.NODE_ENV === 'production') {
        // Production: Use real SMTP service (Gmail, SendGrid, etc.)
        this.transporter = nodemailer.createTransport({
          service: 'gmail', // or 'sendgrid', 'mailgun', etc.
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        });
      } else {
        // Development: Use Ethereal Email (fake SMTP)
        const testAccount = await nodemailer.createTestAccount();
        this.transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass
          }
        });
      }

      // Verify connection
      await this.transporter.verify();
      this.isConfigured = true;
      console.log('✅ Email service configured successfully');
    } catch (error) {
      console.error('❌ Email service configuration failed:', error.message);
      this.isConfigured = false;
    }
  }

  /**
   * Send SOP submission notification
   */
  async sendSOPSubmittedNotification(sopSubmission, reviewers) {
    const templateData = {
      sopTitle: sopSubmission.template?.title || 'SOP Form',
      sopNumber: sopSubmission.documentNumber,
      submitterName: sopSubmission.submittedBy?.name,
      submissionDate: new Date(sopSubmission.submissionDate).toLocaleDateString(),
      location: sopSubmission.location?.name || 'Unknown Location',
      reviewUrl: `${process.env.FRONTEND_URL}/sop-submissions/${sopSubmission._id}`,
      companyName: 'Salix SOP System'
    };

    const subject = `New SOP Submission: ${templateData.sopTitle}`;
    const htmlContent = this.generateSOPSubmittedHTML(templateData);
    const textContent = this.generateSOPSubmittedText(templateData);

    // Send to all reviewers
    const emailPromises = reviewers.map(reviewer =>
      this.sendEmail({
        to: reviewer.email,
        subject,
        html: htmlContent,
        text: textContent
      })
    );

    const results = await Promise.allSettled(emailPromises);

    // Log notification
    await this.logNotification({
      type: 'sop_submitted',
      recipients: reviewers.map(r => ({ user: r._id, email: r.email })),
      title: subject,
      message: textContent,
      relatedSOP: sopSubmission._id,
      tenant: sopSubmission.tenant
    });

    return results;
  }

  /**
   * Send SOP approval notification
   */
  async sendSOPApprovedNotification(sopSubmission) {
    const templateData = {
      sopTitle: sopSubmission.template?.title || 'SOP Form',
      sopNumber: sopSubmission.documentNumber,
      submitterName: sopSubmission.submittedBy?.name,
      reviewerName: sopSubmission.reviewedBy?.name,
      approvalDate: new Date(sopSubmission.reviewDate).toLocaleDateString(),
      comments: sopSubmission.reviewComments || 'No additional comments',
      viewUrl: `${process.env.FRONTEND_URL}/sop-submissions/${sopSubmission._id}`,
      companyName: 'Salix SOP System'
    };

    const subject = `SOP Approved: ${templateData.sopTitle}`;
    const htmlContent = this.generateSOPApprovedHTML(templateData);
    const textContent = this.generateSOPApprovedText(templateData);

    const result = await this.sendEmail({
      to: sopSubmission.submittedBy.email,
      subject,
      html: htmlContent,
      text: textContent
    });

    // Log notification
    await this.logNotification({
      type: 'sop_approved',
      recipients: [{ user: sopSubmission.submittedBy._id, email: sopSubmission.submittedBy.email }],
      title: subject,
      message: textContent,
      relatedSOP: sopSubmission._id,
      tenant: sopSubmission.tenant
    });

    return result;
  }

  /**
   * Send SOP rejection notification
   */
  async sendSOPRejectedNotification(sopSubmission) {
    const templateData = {
      sopTitle: sopSubmission.template?.title || 'SOP Form',
      sopNumber: sopSubmission.documentNumber,
      submitterName: sopSubmission.submittedBy?.name,
      reviewerName: sopSubmission.reviewedBy?.name,
      rejectionDate: new Date(sopSubmission.reviewDate).toLocaleDateString(),
      comments: sopSubmission.reviewComments || 'Please review and resubmit',
      editUrl: `${process.env.FRONTEND_URL}/sop-submissions/${sopSubmission._id}/edit`,
      companyName: 'Salix SOP System'
    };

    const subject = `SOP Requires Revision: ${templateData.sopTitle}`;
    const htmlContent = this.generateSOPRejectedHTML(templateData);
    const textContent = this.generateSOPRejectedText(templateData);

    const result = await this.sendEmail({
      to: sopSubmission.submittedBy.email,
      subject,
      html: htmlContent,
      text: textContent
    });

    // Log notification
    await this.logNotification({
      type: 'sop_rejected',
      recipients: [{ user: sopSubmission.submittedBy._id, email: sopSubmission.submittedBy.email }],
      title: subject,
      message: textContent,
      relatedSOP: sopSubmission._id,
      tenant: sopSubmission.tenant
    });

    return result;
  }

  /**
   * Core email sending function
   */
  async sendEmail({ to, subject, html, text, attachments = [] }) {
    if (!this.isConfigured) {
      console.warn('⚠️ Email service not configured, skipping email');
      return { success: false, message: 'Email service not configured' };
    }

    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM || 'noreply@salixsop.com',
        to,
        subject,
        html,
        text,
        attachments
      };

      const info = await this.transporter.sendMail(mailOptions);

      console.log('📧 Email sent successfully:', {
        to,
        subject,
        messageId: info.messageId,
        previewUrl: nodemailer.getTestMessageUrl(info) // For development
      });

      return {
        success: true,
        messageId: info.messageId,
        previewUrl: nodemailer.getTestMessageUrl(info)
      };
    } catch (error) {
      console.error('❌ Email sending failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Log notification to database
   */
  async logNotification(notificationData) {
    try {
      const notification = new Notification({
        ...notificationData,
        channels: {
          email: {
            enabled: true,
            sentAt: new Date()
          },
          inApp: {
            enabled: true
          }
        }
      });

      await notification.save();
      return notification;
    } catch (error) {
      console.error('❌ Failed to log notification:', error);
    }
  }

  /**
   * Generate HTML templates (simple versions for now)
   */
  generateSOPSubmittedHTML(data) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">New SOP Submission</h2>
        <p>Hello,</p>
        <p>A new SOP has been submitted and requires your review:</p>
        <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>SOP:</strong> ${data.sopTitle}</p>
          <p><strong>Document Number:</strong> ${data.sopNumber}</p>
          <p><strong>Submitted by:</strong> ${data.submitterName}</p>
          <p><strong>Date:</strong> ${data.submissionDate}</p>
          <p><strong>Location:</strong> ${data.location}</p>
        </div>
        <p>
          <a href="${data.reviewUrl}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
            Review SOP
          </a>
        </p>
        <p>Best regards,<br>${data.companyName}</p>
      </div>
    `;
  }

  generateSOPSubmittedText(data) {
    return `
New SOP Submission

A new SOP has been submitted and requires your review:

SOP: ${data.sopTitle}
Document Number: ${data.sopNumber}
Submitted by: ${data.submitterName}
Date: ${data.submissionDate}
Location: ${data.location}

Review SOP: ${data.reviewUrl}

Best regards,
${data.companyName}
    `.trim();
  }

  generateSOPApprovedHTML(data) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #10b981;">SOP Approved ✅</h2>
        <p>Hello ${data.submitterName},</p>
        <p>Great news! Your SOP submission has been approved:</p>
        <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10b981;">
          <p><strong>SOP:</strong> ${data.sopTitle}</p>
          <p><strong>Document Number:</strong> ${data.sopNumber}</p>
          <p><strong>Approved by:</strong> ${data.reviewerName}</p>
          <p><strong>Date:</strong> ${data.approvalDate}</p>
          <p><strong>Comments:</strong> ${data.comments}</p>
        </div>
        <p>
          <a href="${data.viewUrl}" style="background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
            View SOP
          </a>
        </p>
        <p>Best regards,<br>${data.companyName}</p>
      </div>
    `;
  }

  generateSOPApprovedText(data) {
    return `
SOP Approved ✅

Hello ${data.submitterName},

Great news! Your SOP submission has been approved:

SOP: ${data.sopTitle}
Document Number: ${data.sopNumber}
Approved by: ${data.reviewerName}
Date: ${data.approvalDate}
Comments: ${data.comments}

View SOP: ${data.viewUrl}

Best regards,
${data.companyName}
    `.trim();
  }

  generateSOPRejectedHTML(data) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">SOP Requires Revision</h2>
        <p>Hello ${data.submitterName},</p>
        <p>Your SOP submission requires revision before approval:</p>
        <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
          <p><strong>SOP:</strong> ${data.sopTitle}</p>
          <p><strong>Document Number:</strong> ${data.sopNumber}</p>
          <p><strong>Reviewed by:</strong> ${data.reviewerName}</p>
          <p><strong>Date:</strong> ${data.rejectionDate}</p>
          <p><strong>Comments:</strong> ${data.comments}</p>
        </div>
        <p>
          <a href="${data.editUrl}" style="background: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
            Edit & Resubmit
          </a>
        </p>
        <p>Best regards,<br>${data.companyName}</p>
      </div>
    `;
  }

  generateSOPRejectedText(data) {
    return `
SOP Requires Revision

Hello ${data.submitterName},

Your SOP submission requires revision before approval:

SOP: ${data.sopTitle}
Document Number: ${data.sopNumber}
Reviewed by: ${data.reviewerName}
Date: ${data.rejectionDate}
Comments: ${data.comments}

Edit & Resubmit: ${data.editUrl}

Best regards,
${data.companyName}
    `.trim();
  }
}

// Export singleton instance
module.exports = new EmailService();
