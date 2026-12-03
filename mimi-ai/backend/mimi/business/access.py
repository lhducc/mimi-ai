"""Account authentication shared by service controllers."""
from .services import AuthService


def require_account(request):
    scheme, _, token = request.headers.get('authorization', '').partition(' ')
    return AuthService(request.app.state.business_database).authenticate(
        token if scheme.lower() == 'bearer' else '')
