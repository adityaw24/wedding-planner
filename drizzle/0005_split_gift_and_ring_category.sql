-- "Seserahan & cincin" became two categories. Rows that name only a ring go to
-- "Cincin"; everything else goes to "Seserahan".
UPDATE "tasks" SET "category" = CASE
  WHEN "title" ~* '(cincin|\mrings?\M)' AND "title" !~* '(seserahan|hantaran)' THEN 'Cincin'
  ELSE 'Seserahan'
END WHERE "category" = 'Seserahan & cincin';
--> statement-breakpoint
UPDATE "vendors" SET "category" = CASE
  WHEN "name" ~* '(cincin|\mrings?\M)' AND "name" !~* '(seserahan|hantaran)' THEN 'Cincin'
  ELSE 'Seserahan'
END WHERE "category" = 'Seserahan & cincin';
--> statement-breakpoint
UPDATE "budget_items" SET "category" = CASE
  WHEN "name" ~* '(cincin|\mrings?\M)' AND "name" !~* '(seserahan|hantaran)' THEN 'Cincin'
  ELSE 'Seserahan'
END WHERE "category" = 'Seserahan & cincin';
