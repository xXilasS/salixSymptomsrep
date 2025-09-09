const express = require('express');
const router = express.Router();

// Mock data for demonstration
let notifications = [];
let correctionTasks = [];

// Approve SOP submission
router.post('/sop-submissions/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { comments } = req.body;

    // In a real implementation, you would:
    // 1. Update the submission status in the database
    // 2. Create approval notification
    // 3. Send email notification
    // 4. Log the approval action

    console.log(`Approving submission ${id} with comments: ${comments}`);

    // Mock approval notification
    const notification = {
      id: Date.now().toString(),
      submissionId: id,
      recipientId: 'user-id', // Would come from submission data
      type: 'approval',
      title: `SOP Approved`,
      message: `Your SOP submission has been approved.`,
      actionRequired: false,
      priority: 'medium',
      createdAt: new Date().toISOString()
    };

    notifications.push(notification);

    res.json({
      success: true,
      message: 'Submission approved successfully',
      data: {
        id,
        status: 'approved',
        reviewComments: comments,
        reviewDate: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error approving submission:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve submission'
    });
  }
});

// Reject SOP submission
router.post('/sop-submissions/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectionReason, correctionDeadline } = req.body;

    console.log(`Rejecting submission ${id} with reason: ${rejectionReason}`);

    // Mock rejection notification
    const notification = {
      id: Date.now().toString(),
      submissionId: id,
      recipientId: 'user-id', // Would come from submission data
      type: 'rejection',
      title: `SOP Requires Corrections`,
      message: `Your SOP submission needs corrections. Reason: ${rejectionReason}`,
      actionRequired: true,
      actionUrl: `/corrections`,
      priority: 'high',
      createdAt: new Date().toISOString()
    };

    notifications.push(notification);

    // Create correction task
    const correctionTask = {
      id: Date.now().toString(),
      submissionId: id,
      assignedTo: 'user-id',
      title: `Correct SOP`,
      description: `Address issues in SOP submission`,
      deadline: correctionDeadline,
      priority: 'high',
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    correctionTasks.push(correctionTask);

    res.json({
      success: true,
      message: 'Submission rejected and correction task created',
      data: {
        id,
        status: 'needs-correction',
        rejectionReason,
        correctionDeadline,
        reviewDate: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error rejecting submission:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject submission'
    });
  }
});

// Request corrections for SOP
router.post('/sop-submissions/:id/request-corrections', async (req, res) => {
  try {
    const { id } = req.params;
    const { correctionNotes, specificIssues, deadline } = req.body;

    console.log(`Requesting corrections for submission ${id}`);

    // Mock correction request notification
    const notification = {
      id: Date.now().toString(),
      submissionId: id,
      recipientId: 'user-id',
      type: 'needs_correction',
      title: `Corrections Needed`,
      message: `Please address the following issues:\n${specificIssues.join('\n• ')}\n\nNotes: ${correctionNotes}`,
      actionRequired: true,
      actionUrl: `/corrections`,
      priority: 'high',
      createdAt: new Date().toISOString()
    };

    notifications.push(notification);

    res.json({
      success: true,
      message: 'Correction request sent successfully',
      data: {
        id,
        status: 'needs-correction',
        correctionNotes,
        specificIssues,
        deadline
      }
    });
  } catch (error) {
    console.error('Error requesting corrections:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to request corrections'
    });
  }
});

// Get submissions needing correction by user
router.get('/sop-submissions/needs-correction/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Mock data - in real implementation, query database for submissions
    // with status 'needs-correction' for the specific user
    const mockSubmissions = [
      {
        _id: '6832ef7a4dc3294f685cb971',
        documentNumber: 'SOP-003',
        template: {
          _id: '68328a895bffc90d17ff335a',
          title: 'Storage',
          category: 'Temperature Control'
        },
        submittedBy: {
          _id: userId,
          name: 'Admin User',
          email: 'admin@albionmeatlocker.com'
        },
        status: 'needs-correction',
        formData: {
          formType: 'cooler-temperature',
          entries: [
            { temperature: '11111', time: '05:22', initials: 'cs', notes: 'na' }
          ]
        },
        rejectionReason: 'Temperature reading of 11111°F is outside acceptable range (32-40°F). Please correct this value.',
        correctionDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        submissionDate: '2025-05-25T10:22:50.292Z',
        version: 1
      }
    ];

    res.json({
      success: true,
      data: mockSubmissions
    });
  } catch (error) {
    console.error('Error fetching submissions needing correction:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch submissions needing correction'
    });
  }
});

// Resubmit corrected SOP
router.post('/sop-submissions/:id/resubmit', async (req, res) => {
  try {
    const { id } = req.params;
    const { formData, correctionNotes, status } = req.body;

    console.log(`Resubmitting corrected SOP ${id}`);
    console.log('Request body:', req.body);
    console.log('Form data received:', formData);
    console.log('Correction notes:', correctionNotes);

    // Validate required fields
    if (!formData) {
      return res.status(400).json({
        success: false,
        message: 'Form data is required'
      });
    }

    if (!correctionNotes || !correctionNotes.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Correction notes are required'
      });
    }

    // Mock resubmission notification
    const notification = {
      id: Date.now().toString(),
      submissionId: id,
      recipientId: 'reviewer-id',
      type: 'resubmission_required',
      title: `SOP Resubmitted`,
      message: `A corrected SOP submission has been resubmitted for review.`,
      actionRequired: true,
      actionUrl: `/approvals/review/${id}`,
      priority: 'medium',
      createdAt: new Date().toISOString()
    };

    notifications.push(notification);

    const responseData = {
      id,
      status: status || 'resubmitted',
      formData,
      correctionNotes,
      resubmissionDate: new Date().toISOString()
    };

    console.log('Sending response:', responseData);

    res.json({
      success: true,
      message: 'Corrected SOP resubmitted successfully',
      data: responseData
    });
  } catch (error) {
    console.error('Error resubmitting SOP:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resubmit SOP',
      error: error.message
    });
  }
});

// Get notifications for user
router.get('/notifications/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Filter notifications for the user
    const userNotifications = notifications.filter(n => n.recipientId === userId);

    res.json({
      success: true,
      data: userNotifications
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications'
    });
  }
});

// Mark notification as read
router.post('/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;

    const notification = notifications.find(n => n.id === id);
    if (notification) {
      notification.readAt = new Date().toISOString();
    }

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read'
    });
  }
});

// Acknowledge notification
router.post('/notifications/:id/acknowledge', async (req, res) => {
  try {
    const { id } = req.params;

    const notification = notifications.find(n => n.id === id);
    if (notification) {
      notification.acknowledgedAt = new Date().toISOString();
    }

    res.json({
      success: true,
      message: 'Notification acknowledged'
    });
  } catch (error) {
    console.error('Error acknowledging notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to acknowledge notification'
    });
  }
});

// Create notification (for internal use)
router.post('/notifications', async (req, res) => {
  try {
    const notification = {
      id: Date.now().toString(),
      ...req.body,
      createdAt: new Date().toISOString()
    };

    notifications.push(notification);

    res.json({
      success: true,
      message: 'Notification created',
      data: notification
    });
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create notification'
    });
  }
});

// Create correction task
router.post('/tasks/correction', async (req, res) => {
  try {
    const task = {
      id: Date.now().toString(),
      ...req.body,
      createdAt: new Date().toISOString()
    };

    correctionTasks.push(task);

    res.json({
      success: true,
      message: 'Correction task created',
      data: task
    });
  } catch (error) {
    console.error('Error creating correction task:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create correction task'
    });
  }
});

module.exports = router;
