import MySQLdb
print('module file', MySQLdb.__file__)
print('attrs', [a for a in dir(MySQLdb) if 'version' in a.lower()])
try:
    print('version_info', MySQLdb.version_info)
except Exception as e:
    print('version_info error', e)
import pkg_resources
print('pkg resources version', pkg_resources.get_distribution('mysqlclient').version)
