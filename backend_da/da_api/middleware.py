import time
import logging

# Use dedicated middleware logger instead of django.server
logger = logging.getLogger('middleware')

class RequestTimingMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start_time = time.time()

        response = self.get_response(request)

        duration = time.time() - start_time
        # Log as a simple message without trying to use special fields
        logger.info(
            f"{request.method} {request.path} - completed in {duration:.4f}s - status: {response.status_code}"
        )

        return response
