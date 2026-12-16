from django.db import migrations

class Migration(migrations.Migration):
    dependencies = [
        ('da_api', '0002_alter_instructor_student_session_limit'),
    ]

    operations = [
        migrations.RunSQL(
            sql='CREATE INDEX auth_user_username_idx ON auth_user (username);',
            reverse_sql='DROP INDEX auth_user_username_idx ON auth_user;',
        ),
    ]
