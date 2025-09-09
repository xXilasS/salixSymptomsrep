/**
 * ADVANCED SEARCH SERVICE - Enterprise Search & Filtering
 * Handles: Complex queries, full-text search, faceted search, saved searches
 */

const SOPSubmission = require('../models/SOPSubmission');

class SearchService {
  constructor() {
    this.defaultLimit = 20;
    this.maxLimit = 100;
  }

  /**
   * Advanced SOP Search with multiple filters
   */
  async searchSOPs(searchParams, user) {
    try {
      console.log('🔍 Advanced SOP search:', searchParams);

      const {
        query = '',
        status = [],
        dateFrom,
        dateTo,
        submittedBy = [],
        reviewedBy = [],
        location = [],
        template = [],
        sortBy = 'submissionDate',
        sortOrder = 'desc',
        page = 1,
        limit = this.defaultLimit,
        includeFormData = false
      } = searchParams;

      // Build MongoDB aggregation pipeline
      const pipeline = [];

      // Match stage - base filters
      const matchStage = this.buildMatchStage({
        query,
        status,
        dateFrom,
        dateTo,
        submittedBy,
        reviewedBy,
        location,
        template,
        user
      });

      pipeline.push({ $match: matchStage });

      // Lookup stages for population
      pipeline.push(
        {
          $lookup: {
            from: 'soptemplates',
            localField: 'template',
            foreignField: '_id',
            as: 'template'
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: 'submittedBy',
            foreignField: '_id',
            as: 'submittedBy'
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: 'reviewedBy',
            foreignField: '_id',
            as: 'reviewedBy'
          }
        },
        {
          $lookup: {
            from: 'locations',
            localField: 'location',
            foreignField: '_id',
            as: 'location'
          }
        }
      );

      // Unwind arrays
      pipeline.push(
        { $unwind: { path: '$template', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$submittedBy', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$reviewedBy', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$location', preserveNullAndEmptyArrays: true } }
      );

      // Text search stage (if query provided)
      if (query) {
        pipeline.push({
          $addFields: {
            searchScore: {
              $add: [
                { $cond: [{ $regexMatch: { input: '$template.title', regex: query, options: 'i' } }, 10, 0] },
                { $cond: [{ $regexMatch: { input: '$documentNumber', regex: query, options: 'i' } }, 8, 0] },
                { $cond: [{ $regexMatch: { input: '$submittedBy.name', regex: query, options: 'i' } }, 5, 0] },
                { $cond: [{ $regexMatch: { input: '$location.name', regex: query, options: 'i' } }, 3, 0] },
                { $cond: [{ $regexMatch: { input: { $toString: '$formData' }, regex: query, options: 'i' } }, 1, 0] }
              ]
            }
          }
        });

        // Filter out results with no search score
        pipeline.push({
          $match: { searchScore: { $gt: 0 } }
        });
      }

      // Project stage - select fields
      const projectStage = {
        _id: 1,
        documentNumber: 1,
        status: 1,
        submissionDate: 1,
        reviewDate: 1,
        reviewComments: 1,
        'template._id': 1,
        'template.title': 1,
        'template.documentNumber': 1,
        'submittedBy._id': 1,
        'submittedBy.name': 1,
        'submittedBy.email': 1,
        'reviewedBy._id': 1,
        'reviewedBy.name': 1,
        'reviewedBy.email': 1,
        'location._id': 1,
        'location.name': 1,
        'location.code': 1,
        searchScore: 1
      };

      if (includeFormData) {
        projectStage.formData = 1;
      }

      pipeline.push({ $project: projectStage });

      // Sort stage
      const sortStage = {};
      if (query && !searchParams.sortBy) {
        sortStage.searchScore = -1;
        sortStage.submissionDate = -1;
      } else {
        sortStage[sortBy] = sortOrder === 'desc' ? -1 : 1;
      }
      pipeline.push({ $sort: sortStage });

      // Pagination
      const skip = (page - 1) * Math.min(limit, this.maxLimit);
      pipeline.push({ $skip: skip });
      pipeline.push({ $limit: Math.min(limit, this.maxLimit) });

      // Execute search
      const results = await SOPSubmission.aggregate(pipeline);

      // Get total count for pagination
      const countPipeline = pipeline.slice(0, -2); // Remove skip and limit
      countPipeline.push({ $count: 'total' });
      const countResult = await SOPSubmission.aggregate(countPipeline);
      const total = countResult[0]?.total || 0;

      // Get search facets
      const facets = await this.getSearchFacets(matchStage, user);

      return {
        results,
        pagination: {
          page: parseInt(page),
          limit: Math.min(limit, this.maxLimit),
          total,
          pages: Math.ceil(total / Math.min(limit, this.maxLimit))
        },
        facets,
        searchParams
      };
    } catch (error) {
      console.error('❌ Search error:', error);
      throw new Error(`Search failed: ${error.message}`);
    }
  }

  /**
   * Build MongoDB match stage for search
   */
  buildMatchStage({ status, dateFrom, dateTo, submittedBy, reviewedBy, location, template, user }) {
    const match = {};

    // Tenant filter (multi-tenant support)
    if (user.tenant) {
      match.tenant = user.tenant;
    }

    // Status filter
    if (status && status.length > 0) {
      match.status = { $in: status };
    }

    // Date range filter
    if (dateFrom || dateTo) {
      match.submissionDate = {};
      if (dateFrom) {
        match.submissionDate.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        match.submissionDate.$lte = new Date(dateTo);
      }
    }

    // User filters
    if (submittedBy && submittedBy.length > 0) {
      const mongoose = require('mongoose');
      match.submittedBy = { $in: submittedBy.map(id => new mongoose.Types.ObjectId(id)) };
    }

    if (reviewedBy && reviewedBy.length > 0) {
      const mongoose = require('mongoose');
      match.reviewedBy = { $in: reviewedBy.map(id => new mongoose.Types.ObjectId(id)) };
    }

    // Location filter
    if (location && location.length > 0) {
      const mongoose = require('mongoose');
      match.location = { $in: location.map(id => new mongoose.Types.ObjectId(id)) };
    }

    // Template filter
    if (template && template.length > 0) {
      const mongoose = require('mongoose');
      match.template = { $in: template.map(id => new mongoose.Types.ObjectId(id)) };
    }

    return match;
  }

  /**
   * Get search facets for filtering
   */
  async getSearchFacets(baseMatch) {
    try {
      const facetPipeline = [
        { $match: baseMatch },
        {
          $facet: {
            statusCounts: [
              { $group: { _id: '$status', count: { $sum: 1 } } },
              { $sort: { _id: 1 } }
            ],
            templateCounts: [
              {
                $lookup: {
                  from: 'soptemplates',
                  localField: 'template',
                  foreignField: '_id',
                  as: 'template'
                }
              },
              { $unwind: '$template' },
              { $group: { _id: { id: '$template._id', title: '$template.title' }, count: { $sum: 1 } } },
              { $sort: { count: -1 } },
              { $limit: 10 }
            ],
            locationCounts: [
              {
                $lookup: {
                  from: 'locations',
                  localField: 'location',
                  foreignField: '_id',
                  as: 'location'
                }
              },
              { $unwind: '$location' },
              { $group: { _id: { id: '$location._id', name: '$location.name' }, count: { $sum: 1 } } },
              { $sort: { count: -1 } },
              { $limit: 10 }
            ],
            submitterCounts: [
              {
                $lookup: {
                  from: 'users',
                  localField: 'submittedBy',
                  foreignField: '_id',
                  as: 'submittedBy'
                }
              },
              { $unwind: '$submittedBy' },
              { $group: { _id: { id: '$submittedBy._id', name: '$submittedBy.name' }, count: { $sum: 1 } } },
              { $sort: { count: -1 } },
              { $limit: 10 }
            ],
            dateRanges: [
              {
                $group: {
                  _id: null,
                  minDate: { $min: '$submissionDate' },
                  maxDate: { $max: '$submissionDate' }
                }
              }
            ]
          }
        }
      ];

      const facetResults = await SOPSubmission.aggregate(facetPipeline);
      const facets = facetResults[0] || {};

      return {
        status: facets.statusCounts || [],
        templates: facets.templateCounts || [],
        locations: facets.locationCounts || [],
        submitters: facets.submitterCounts || [],
        dateRange: facets.dateRanges[0] || { minDate: null, maxDate: null }
      };
    } catch (error) {
      console.error('❌ Facets error:', error);
      return {
        status: [],
        templates: [],
        locations: [],
        submitters: [],
        dateRange: { minDate: null, maxDate: null }
      };
    }
  }

  /**
   * Quick search for autocomplete
   */
  async quickSearch(query, user, limit = 10) {
    try {
      if (!query || query.length < 2) {
        return [];
      }

      // Initial match for basic fields
      const initialMatch = {
        documentNumber: { $regex: query, $options: 'i' }
      };

      if (user.tenant) {
        initialMatch.tenant = user.tenant;
      }

      const results = await SOPSubmission.aggregate([
        { $match: initialMatch },
        {
          $lookup: {
            from: 'soptemplates',
            localField: 'template',
            foreignField: '_id',
            as: 'template'
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: 'submittedBy',
            foreignField: '_id',
            as: 'submittedBy'
          }
        },
        { $unwind: { path: '$template', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$submittedBy', preserveNullAndEmptyArrays: true } },
        // Second match after population for template and user fields
        {
          $match: {
            $or: [
              { documentNumber: { $regex: query, $options: 'i' } },
              { 'template.title': { $regex: query, $options: 'i' } },
              { 'submittedBy.name': { $regex: query, $options: 'i' } }
            ]
          }
        },
        {
          $project: {
            _id: 1,
            documentNumber: 1,
            status: 1,
            'template.title': 1,
            'submittedBy.name': 1,
            submissionDate: 1
          }
        },
        { $sort: { submissionDate: -1 } },
        { $limit: limit }
      ]);

      return results;
    } catch (error) {
      console.error('❌ Quick search error:', error);
      return [];
    }
  }

  /**
   * Save search query for user
   */
  saveSearch(searchParams, name, user) {
    try {
      // This would save to a SavedSearch model
      // For now, we'll just return the search params
      const savedSearch = {
        _id: new Date().getTime().toString(),
        name,
        searchParams,
        userId: user._id,
        createdAt: new Date()
      };

      console.log('💾 Saved search:', savedSearch);
      return savedSearch;
    } catch (error) {
      console.error('❌ Save search error:', error);
      throw new Error(`Failed to save search: ${error.message}`);
    }
  }

  /**
   * Get search suggestions based on user history
   */
  getSearchSuggestions() {
    try {
      // Get popular search terms
      const suggestions = [
        'approved',
        'pending',
        'rejected',
        'last week',
        'this month',
        'HACCP',
        'cleaning',
        'temperature',
        'inspection'
      ];

      return suggestions;
    } catch (error) {
      console.error('❌ Search suggestions error:', error);
      return [];
    }
  }
}

// Export singleton instance
module.exports = new SearchService();
