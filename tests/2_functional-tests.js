const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function () {
  const project = `functional-test-${Date.now()}`;

  let issueId;
  let issueIdToDelete;

  test('Create an issue with every field', function (done) {
    chai
      .request(server)
      .post(`/api/issues/${project}`)
      .send({
        issue_title: 'Complete issue',
        issue_text: 'This issue contains every field',
        created_by: 'Diego',
        assigned_to: 'Tester',
        status_text: 'In progress'
      })
      .end(function (error, response) {
        assert.equal(response.status, 200);

        assert.equal(
          response.body.issue_title,
          'Complete issue'
        );

        assert.equal(
          response.body.issue_text,
          'This issue contains every field'
        );

        assert.equal(response.body.created_by, 'Diego');
        assert.equal(response.body.assigned_to, 'Tester');
        assert.equal(response.body.status_text, 'In progress');
        assert.equal(response.body.open, true);

        assert.property(response.body, '_id');
        assert.property(response.body, 'created_on');
        assert.property(response.body, 'updated_on');

        issueId = response.body._id;

        done();
      });
  });

  test(
    'Create an issue with only required fields',
    function (done) {
      chai
        .request(server)
        .post(`/api/issues/${project}`)
        .send({
          issue_title: 'Required fields issue',
          issue_text: 'Only required fields were sent',
          created_by: 'Second User'
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);

          assert.equal(
            response.body.issue_title,
            'Required fields issue'
          );

          assert.equal(
            response.body.issue_text,
            'Only required fields were sent'
          );

          assert.equal(
            response.body.created_by,
            'Second User'
          );

          assert.equal(response.body.assigned_to, '');
          assert.equal(response.body.status_text, '');
          assert.equal(response.body.open, true);

          assert.property(response.body, '_id');
          assert.property(response.body, 'created_on');
          assert.property(response.body, 'updated_on');

          issueIdToDelete = response.body._id;

          done();
        });
    }
  );

  test(
    'Create an issue with missing required fields',
    function (done) {
      chai
        .request(server)
        .post(`/api/issues/${project}`)
        .send({
          issue_title: 'Incomplete issue'
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);

          assert.deepEqual(response.body, {
            error: 'required field(s) missing'
          });

          done();
        });
    }
  );

  test(
    'View issues on a project',
    function (done) {
      chai
        .request(server)
        .get(`/api/issues/${project}`)
        .end(function (error, response) {
          assert.equal(response.status, 200);
          assert.isArray(response.body);
          assert.isAtLeast(response.body.length, 2);

          const firstIssue = response.body.find(
            issue => issue._id === issueId
          );

          const secondIssue = response.body.find(
            issue => issue._id === issueIdToDelete
          );

          assert.isObject(firstIssue);
          assert.isObject(secondIssue);

          done();
        });
    }
  );

  test(
    'View issues on a project with one filter',
    function (done) {
      chai
        .request(server)
        .get(`/api/issues/${project}`)
        .query({
          created_by: 'Diego'
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);
          assert.isArray(response.body);
          assert.isAtLeast(response.body.length, 1);

          response.body.forEach(function (issue) {
            assert.equal(issue.created_by, 'Diego');
          });

          done();
        });
    }
  );

  test(
    'View issues on a project with multiple filters',
    function (done) {
      chai
        .request(server)
        .get(`/api/issues/${project}`)
        .query({
          issue_title: 'Complete issue',
          open: true
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);
          assert.isArray(response.body);
          assert.isAtLeast(response.body.length, 1);

          response.body.forEach(function (issue) {
            assert.equal(
              issue.issue_title,
              'Complete issue'
            );

            assert.equal(issue.open, true);
          });

          done();
        });
    }
  );

  test(
    'Update one field on an issue',
    function (done) {
      chai
        .request(server)
        .put(`/api/issues/${project}`)
        .send({
          _id: issueId,
          status_text: 'Under review'
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);

          assert.deepEqual(response.body, {
            result: 'successfully updated',
            _id: issueId
          });

          done();
        });
    }
  );

  test(
    'Update multiple fields on an issue',
    function (done) {
      chai
        .request(server)
        .put(`/api/issues/${project}`)
        .send({
          _id: issueId,
          issue_title: 'Updated issue title',
          assigned_to: 'Updated Tester',
          open: false
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);

          assert.deepEqual(response.body, {
            result: 'successfully updated',
            _id: issueId
          });

          chai
            .request(server)
            .get(`/api/issues/${project}`)
            .query({
              _id: issueId
            })
            .end(function (getError, getResponse) {
              assert.equal(getResponse.status, 200);
              assert.equal(getResponse.body.length, 1);

              assert.equal(
                getResponse.body[0].issue_title,
                'Updated issue title'
              );

              assert.equal(
                getResponse.body[0].assigned_to,
                'Updated Tester'
              );

              assert.equal(
                getResponse.body[0].open,
                false
              );

              done();
            });
        });
    }
  );

  test(
    'Update an issue with missing _id',
    function (done) {
      chai
        .request(server)
        .put(`/api/issues/${project}`)
        .send({
          issue_title: 'Missing ID'
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);

          assert.deepEqual(response.body, {
            error: 'missing _id'
          });

          done();
        });
    }
  );

  test(
    'Update an issue with no fields to update',
    function (done) {
      chai
        .request(server)
        .put(`/api/issues/${project}`)
        .send({
          _id: issueId
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);

          assert.deepEqual(response.body, {
            error: 'no update field(s) sent',
            _id: issueId
          });

          done();
        });
    }
  );

  test(
    'Update an issue with an invalid _id',
    function (done) {
      const invalidId = '000000000000000000000000';

      chai
        .request(server)
        .put(`/api/issues/${project}`)
        .send({
          _id: invalidId,
          issue_title: 'Invalid ID update'
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);

          assert.deepEqual(response.body, {
            error: 'could not update',
            _id: invalidId
          });

          done();
        });
    }
  );

  test(
    'Delete an issue',
    function (done) {
      chai
        .request(server)
        .delete(`/api/issues/${project}`)
        .send({
          _id: issueIdToDelete
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);

          assert.deepEqual(response.body, {
            result: 'successfully deleted',
            _id: issueIdToDelete
          });

          done();
        });
    }
  );

  test(
    'Delete an issue with an invalid _id',
    function (done) {
      const invalidId = '111111111111111111111111';

      chai
        .request(server)
        .delete(`/api/issues/${project}`)
        .send({
          _id: invalidId
        })
        .end(function (error, response) {
          assert.equal(response.status, 200);

          assert.deepEqual(response.body, {
            error: 'could not delete',
            _id: invalidId
          });

          done();
        });
    }
  );

  test(
    'Delete an issue with missing _id',
    function (done) {
      chai
        .request(server)
        .delete(`/api/issues/${project}`)
        .send({})
        .end(function (error, response) {
          assert.equal(response.status, 200);

          assert.deepEqual(response.body, {
            error: 'missing _id'
          });

          done();
        });
    }
  );
});