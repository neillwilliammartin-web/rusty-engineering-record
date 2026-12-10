-- The usage_source column is part of migration 0003 so fresh and recovered
-- D1 databases share one final table shape. The live database already had
-- this column before its Wrangler migration ledger was initialised.
-- Keep this numbered step harmless so a future migration run does not try
-- to add an existing column a second time.
SELECT 1;
