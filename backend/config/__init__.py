# Patch for XAMPP MariaDB 10.4+ compatibility with Django 5.x
try:
    from django.db.backends.base.base import BaseDatabaseWrapper
    BaseDatabaseWrapper.check_database_version_supported = lambda self: None

    from django.db.backends.mysql.features import DatabaseFeatures
    # MariaDB < 10.5 does not support RETURNING on INSERT statements
    DatabaseFeatures.can_return_columns_from_insert = property(
        lambda self: bool(self.connection.mysql_is_mariadb and self.connection.mysql_version >= (10, 5, 0))
    )
except Exception:
    pass


try:
    import pymysql
    pymysql.install_as_MySQLdb()
    if hasattr(pymysql, 'version_info') and pymysql.version_info < (2, 2, 0):
        pymysql.version_info = (2, 2, 1, 'final', 0)
except (ImportError, Exception):
    pass


