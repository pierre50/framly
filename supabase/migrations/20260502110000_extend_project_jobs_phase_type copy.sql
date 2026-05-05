-- Make brief_analysis nullable on projects

ALTER TABLE projects
ALTER COLUMN brief_analysis DROP NOT NULL;