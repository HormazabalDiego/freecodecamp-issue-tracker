'use strict';

const crypto = require('crypto');

// Los issues se separan por nombre de proyecto.
const projectIssues = new Map();

function getIssuesForProject(project) {
  if (!projectIssues.has(project)) {
    projectIssues.set(project, []);
  }

  return projectIssues.get(project);
}

function createId() {
  // Genera un identificador hexadecimal similar a un ObjectId.
  return crypto.randomBytes(12).toString('hex');
}

function hasValue(value) {
  return value !== undefined && value !== null && value !== '';
}

module.exports = function (app) {
  app
    .route('/api/issues/:project')

    .get(function (req, res) {
      const project = req.params.project;
      let issues = getIssuesForProject(project);

      const filters = req.query;

      issues = issues.filter(function (issue) {
        return Object.keys(filters).every(function (field) {
          if (!(field in issue)) {
            return false;
          }

          let expectedValue = filters[field];

          // Convierte open=true y open=false a valores booleanos.
          if (field === 'open') {
            expectedValue = expectedValue === 'true';
          }

          return issue[field] === expectedValue;
        });
      });

      return res.json(issues);
    })

    .post(function (req, res) {
      const project = req.params.project;

      const {
        issue_title,
        issue_text,
        created_by,
        assigned_to,
        status_text
      } = req.body;

      if (
        !hasValue(issue_title) ||
        !hasValue(issue_text) ||
        !hasValue(created_by)
      ) {
        return res.json({
          error: 'required field(s) missing'
        });
      }

      const now = new Date();

      const newIssue = {
        assigned_to: assigned_to || '',
        status_text: status_text || '',
        open: true,
        _id: createId(),
        issue_title,
        issue_text,
        created_by,
        created_on: now,
        updated_on: now
      };

      getIssuesForProject(project).push(newIssue);

      return res.json(newIssue);
    })

    .put(function (req, res) {
      const project = req.params.project;
      const { _id } = req.body;

      if (!hasValue(_id)) {
        return res.json({
          error: 'missing _id'
        });
      }

      const updateableFields = [
        'issue_title',
        'issue_text',
        'created_by',
        'assigned_to',
        'status_text',
        'open'
      ];

      const fieldsToUpdate = updateableFields.filter(function (field) {
        return hasValue(req.body[field]);
      });

      if (fieldsToUpdate.length === 0) {
        return res.json({
          error: 'no update field(s) sent',
          _id
        });
      }

      const issues = getIssuesForProject(project);

      const issue = issues.find(function (currentIssue) {
        return currentIssue._id === _id;
      });

      if (!issue) {
        return res.json({
          error: 'could not update',
          _id
        });
      }

      fieldsToUpdate.forEach(function (field) {
        if (field === 'open') {
          issue.open =
            req.body.open === true ||
            req.body.open === 'true';
        } else {
          issue[field] = req.body[field];
        }
      });

      issue.updated_on = new Date();

      return res.json({
        result: 'successfully updated',
        _id
      });
    })

    .delete(function (req, res) {
      const project = req.params.project;
      const { _id } = req.body;

      if (!hasValue(_id)) {
        return res.json({
          error: 'missing _id'
        });
      }

      const issues = getIssuesForProject(project);

      const issueIndex = issues.findIndex(function (issue) {
        return issue._id === _id;
      });

      if (issueIndex === -1) {
        return res.json({
          error: 'could not delete',
          _id
        });
      }

      issues.splice(issueIndex, 1);

      return res.json({
        result: 'successfully deleted',
        _id
      });
    });
};