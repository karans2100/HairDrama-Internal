from flask import Response, jsonify, make_response


class APIResponse(Response):
    @classmethod
    def respond(cls, data, code):
        return make_response(jsonify(data=data), code)
