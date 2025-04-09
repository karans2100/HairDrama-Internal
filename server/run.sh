



# Run required migrations
flask db upgrade -d core/migrations

# Run server
# gunicorn 'core.server:app' --bind 0.0.0.0:8000 --debug
flask run --host=0.0.0.0 --port=8000 --debug