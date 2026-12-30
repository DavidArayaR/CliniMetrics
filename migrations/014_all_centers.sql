INSERT INTO memberships (user_id,center_id,role_id)
SELECT access_roles.user_id,c.id,r.id
FROM (
    SELECT m.user_id,MIN(CASE existing.code WHEN 'admin' THEN 3 WHEN 'editor' THEN 2 ELSE 1 END) AS level_id
    FROM memberships m
    JOIN roles existing ON existing.id=m.role_id
    JOIN users u ON u.id=m.user_id AND u.active
    GROUP BY m.user_id
) access_roles
CROSS JOIN centers c
JOIN roles r ON r.code=CASE access_roles.level_id WHEN 3 THEN 'admin' WHEN 2 THEN 'editor' ELSE 'viewer' END
LEFT JOIN memberships assigned ON assigned.user_id=access_roles.user_id AND assigned.center_id=c.id
WHERE assigned.user_id IS NULL;
