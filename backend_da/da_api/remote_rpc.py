import os

import requests

ORGANIZATION_HOST = os.environ.get('ORGANIZATION_HOST')

def get_organization_session_balance(organization_id: int):
    return requests.get(ORGANIZATION_HOST + '/api/v1/organization/session_balance', params={'organization_id': organization_id})


def consume_organization_session_balance(organization_id: int):
    return requests.post(
        ORGANIZATION_HOST + '/api/v1/organization/session_balance',
        params={'organization_id': organization_id}
    )
