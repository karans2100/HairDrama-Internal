from core import app, db
from core.apis.response import APIResponse


class HDCorpError(Exception):
    status_code = 400

    def __init__(self, status_code, message):
        Exception.__init__(self)
        self.message = message
        self.status_code = status_code

    def to_dict(self):
        """converts the exception message into a dictionary"""
        res = dict()
        res["message"] = self.message
        return res

    def server_error(rollback_db, error):

        if rollback_db:
            db.session.rollback()
        app.logger.exception(error)
        return APIResponse.respond({"message": "Internal server error"}, 500)
