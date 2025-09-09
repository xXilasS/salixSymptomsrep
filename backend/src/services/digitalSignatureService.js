/**
 * DIGITAL SIGNATURE SERVICE - Enterprise Digital Signatures
 * Handles: Electronic signatures, signature verification, audit trails, compliance
 */

const crypto = require('crypto');
const SOPSubmission = require('../models/SOPSubmission');

class DigitalSignatureService {
  constructor() {
    this.algorithm = 'sha256';
    this.signatureTypes = {
      ELECTRONIC: 'electronic',
      DIGITAL: 'digital',
      BIOMETRIC: 'biometric',
      CLICK_TO_SIGN: 'click_to_sign'
    };
  }

  /**
   * Create digital signature for SOP
   */
  async createSignature(sopId, signatureData, user) {
    try {
      console.log('✍️ Creating digital signature for SOP:', sopId);

      const {
        signatureType = this.signatureTypes.ELECTRONIC,
        signatureImage,
        biometricData,
        ipAddress,
        userAgent,
        geolocation,
        reason = 'SOP Approval',
        intent = 'I approve this SOP submission'
      } = signatureData;

      // Get SOP submission
      const sopSubmission = await SOPSubmission.findById(sopId);
      if (!sopSubmission) {
        throw new Error('SOP submission not found');
      }

      // Check if user is authorized to sign
      if (!this.canUserSign(user, sopSubmission)) {
        throw new Error('User not authorized to sign this SOP');
      }

      // Check if already signed by this user
      const existingSignature = sopSubmission.digitalSignatures?.find(
        sig => sig.signedBy.toString() === user._id.toString()
      );

      if (existingSignature) {
        throw new Error('SOP already signed by this user');
      }

      // Generate signature hash
      const signatureHash = this.generateSignatureHash({
        sopId,
        userId: user._id,
        timestamp: new Date(),
        sopData: sopSubmission.formData,
        intent
      });

      // Create signature record
      const signature = {
        signedBy: user._id,
        signedAt: new Date(),
        signatureType,
        signatureHash,
        reason,
        intent,
        metadata: {
          ipAddress,
          userAgent,
          geolocation,
          signatureImage: signatureImage ? this.processSignatureImage(signatureImage) : null,
          biometricData: biometricData ? this.processBiometricData(biometricData) : null
        },
        verification: {
          isVerified: true,
          verificationMethod: 'system_generated',
          verificationDate: new Date()
        }
      };

      // Add signature to SOP
      if (!sopSubmission.digitalSignatures) {
        sopSubmission.digitalSignatures = [];
      }
      sopSubmission.digitalSignatures.push(signature);

      // Update SOP status if all required signatures are present
      await this.checkSignatureCompleteness(sopSubmission);

      await sopSubmission.save();

      // Create audit trail entry
      await this.createSignatureAuditTrail(sopId, signature, user);

      console.log('✅ Digital signature created successfully');
      return signature;

    } catch (error) {
      console.error('❌ Digital signature creation failed:', error);
      throw new Error(`Digital signature creation failed: ${error.message}`);
    }
  }

  /**
   * Verify digital signature
   */
  async verifySignature(sopId, signatureId) {
    try {
      console.log('🔍 Verifying digital signature:', signatureId);

      const sopSubmission = await SOPSubmission.findById(sopId)
        .populate('digitalSignatures.signedBy', 'name email');

      if (!sopSubmission) {
        throw new Error('SOP submission not found');
      }

      const signature = sopSubmission.digitalSignatures.find(
        sig => sig._id.toString() === signatureId
      );

      if (!signature) {
        throw new Error('Signature not found');
      }

      // Verify signature hash
      const expectedHash = this.generateSignatureHash({
        sopId,
        userId: signature.signedBy._id,
        timestamp: signature.signedAt,
        sopData: sopSubmission.formData,
        intent: signature.intent
      });

      const isValid = signature.signatureHash === expectedHash;

      // Update verification status
      signature.verification = {
        ...signature.verification,
        isVerified: isValid,
        lastVerificationDate: new Date(),
        verificationMethod: 'hash_comparison'
      };

      await sopSubmission.save();

      console.log(`${isValid ? '✅' : '❌'} Signature verification result:`, isValid);
      return {
        isValid,
        signature,
        verificationDate: new Date(),
        details: {
          expectedHash,
          actualHash: signature.signatureHash,
          signedBy: signature.signedBy,
          signedAt: signature.signedAt
        }
      };

    } catch (error) {
      console.error('❌ Signature verification failed:', error);
      throw new Error(`Signature verification failed: ${error.message}`);
    }
  }

  /**
   * Get signature requirements for SOP
   */
  getSignatureRequirements(sopSubmission) {
    const requirements = {
      required: [],
      optional: [],
      completed: sopSubmission.digitalSignatures || []
    };

    // Based on SOP type and status, determine required signatures
    switch (sopSubmission.status) {
    case 'submitted':
      requirements.required.push({
        role: 'usda',
        description: 'USDA Inspector Approval',
        required: true
      });
      requirements.optional.push({
        role: 'admin',
        description: 'Administrative Review',
        required: false
      });
      break;

    case 'approved':
      requirements.required.push({
        role: 'qa',
        description: 'QA Acknowledgment',
        required: true
      });
      break;
    }

    // Check completion status
    requirements.isComplete = this.areRequiredSignaturesComplete(
      requirements.required,
      requirements.completed
    );

    return requirements;
  }

  /**
   * Generate cryptographic signature hash
   */
  generateSignatureHash(data) {
    const hashInput = JSON.stringify({
      sopId: data.sopId,
      userId: data.userId,
      timestamp: data.timestamp.toISOString(),
      sopDataHash: this.hashObject(data.sopData),
      intent: data.intent
    });

    return crypto
      .createHash(this.algorithm)
      .update(hashInput)
      .digest('hex');
  }

  /**
   * Hash object for signature verification
   */
  hashObject(obj) {
    return crypto
      .createHash(this.algorithm)
      .update(JSON.stringify(obj))
      .digest('hex');
  }

  /**
   * Check if user can sign SOP
   */
  canUserSign(user, sopSubmission) {
    // Admin and USDA can always sign
    if (user.role === 'admin' || user.role === 'usda') {
      return true;
    }

    // QA can sign their own submissions or approved SOPs
    if (user.role === 'qa') {
      return sopSubmission.submittedBy.toString() === user._id.toString() ||
             sopSubmission.status === 'approved';
    }

    return false;
  }

  /**
   * Check if all required signatures are present
   */
  checkSignatureCompleteness(sopSubmission) {
    const requirements = this.getSignatureRequirements(sopSubmission);

    if (requirements.isComplete) {
      // Update SOP status or add completion flag
      sopSubmission.signatureStatus = 'complete';
      sopSubmission.signatureCompletedAt = new Date();
    }
  }

  /**
   * Check if required signatures are complete
   */
  areRequiredSignaturesComplete(required, completed) {
    return required.every(req => {
      return completed.some(comp => {
        // Check if signature matches requirement
        return comp.signedBy &&
               comp.verification?.isVerified &&
               this.matchesRequirement(comp, req);
      });
    });
  }

  /**
   * Check if signature matches requirement
   */
  matchesRequirement() {
    // This would check if the signature meets the requirement
    // For now, simplified check based on role
    return true; // Placeholder implementation
  }

  /**
   * Process signature image (base64 to secure storage)
   */
  processSignatureImage(signatureImage) {
    try {
      // Validate image format
      if (!signatureImage.startsWith('data:image/')) {
        throw new Error('Invalid signature image format');
      }

      // Extract base64 data
      const base64Data = signatureImage.split(',')[1];

      // Generate hash for integrity
      const imageHash = crypto
        .createHash('sha256')
        .update(base64Data)
        .digest('hex');

      return {
        hash: imageHash,
        format: signatureImage.split(';')[0].split(':')[1],
        size: base64Data.length,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('Error processing signature image:', error);
      return null;
    }
  }

  /**
   * Process biometric data
   */
  processBiometricData(biometricData) {
    try {
      // Hash biometric data for privacy
      const biometricHash = crypto
        .createHash('sha256')
        .update(JSON.stringify(biometricData))
        .digest('hex');

      return {
        hash: biometricHash,
        type: biometricData.type || 'unknown',
        confidence: biometricData.confidence || 0,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('Error processing biometric data:', error);
      return null;
    }
  }

  /**
   * Create signature audit trail
   */
  createSignatureAuditTrail(sopId, signature, user) {
    try {
      const auditEntry = {
        action: 'signature_created',
        sopId,
        userId: user._id,
        signatureId: signature._id,
        timestamp: new Date(),
        details: {
          signatureType: signature.signatureType,
          reason: signature.reason,
          ipAddress: signature.metadata?.ipAddress,
          userAgent: signature.metadata?.userAgent
        }
      };

      // This would save to an audit trail collection
      console.log('📝 Signature audit trail created:', auditEntry);
      return auditEntry;
    } catch (error) {
      console.error('Error creating signature audit trail:', error);
    }
  }

  /**
   * Get signature statistics
   */
  async getSignatureStats(filters = {}) {
    try {
      const pipeline = [
        { $unwind: '$digitalSignatures' },
        {
          $group: {
            _id: null,
            totalSignatures: { $sum: 1 },
            byType: {
              $push: '$digitalSignatures.signatureType'
            },
            byUser: {
              $push: '$digitalSignatures.signedBy'
            }
          }
        }
      ];

      if (filters.dateFrom || filters.dateTo) {
        const dateMatch = {};
        if (filters.dateFrom) {
          dateMatch['digitalSignatures.signedAt'] = { $gte: new Date(filters.dateFrom) };
        }
        if (filters.dateTo) {
          dateMatch['digitalSignatures.signedAt'] = {
            ...dateMatch['digitalSignatures.signedAt'],
            $lte: new Date(filters.dateTo)
          };
        }
        pipeline.unshift({ $match: dateMatch });
      }

      const stats = await SOPSubmission.aggregate(pipeline);
      return stats[0] || { totalSignatures: 0, byType: [], byUser: [] };
    } catch (error) {
      console.error('Error getting signature stats:', error);
      return { totalSignatures: 0, byType: [], byUser: [] };
    }
  }
}

// Export singleton instance
module.exports = new DigitalSignatureService();
