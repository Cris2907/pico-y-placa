import sys
from django.conf import settings
from django.core.management import execute_from_command_line

if __name__ == "__main__":
    settings.configure(INSTALLED_APPS=["calendar_data"], USE_TZ=True)
    execute_from_command_line(sys.argv)
