select table_schema, table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    '[test_dept1] Office Database 1',
    '[test_dept1] Office Database 2'
  );