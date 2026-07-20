SELECT 'CREATE DATABASE expert_listing_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'expert_listing_test')\gexec
