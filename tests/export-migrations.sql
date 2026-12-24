-- Natijani supabase/migrations/0002_all.sql fayliga saqlang
select string_agg('-- '||name||E'\n'||array_to_string(statements, E';\n')||';', E'\n\n' order by version) from supabase_migrations.schema_migrations;
