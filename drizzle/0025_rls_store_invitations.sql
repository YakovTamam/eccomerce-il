GRANT SELECT, INSERT, UPDATE, DELETE ON store_invitations TO app_rls;
--> statement-breakpoint
ALTER TABLE store_invitations ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON store_invitations
  USING (store_id = NULLIF(current_setting('app.store_id', true), '')::uuid)
  WITH CHECK (store_id = NULLIF(current_setting('app.store_id', true), '')::uuid);
