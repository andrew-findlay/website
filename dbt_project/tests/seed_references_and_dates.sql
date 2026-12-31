with invalid_references as (
    select 'contact_method.person_id' as relation_name, c.id as row_id from {{ source('raw', 'contact_method') }} c left join {{ source('raw', 'person') }} p on p.id = c.person_id where p.id is null
    union all select 'social_profile.person_id', s.id from {{ source('raw', 'social_profile') }} s left join {{ source('raw', 'person') }} p on p.id = s.person_id where p.id is null
    union all select 'role.person_id', r.id from {{ source('raw', 'role') }} r left join {{ source('raw', 'person') }} p on p.id = r.person_id where p.id is null
    union all select 'role.employer_id', r.id from {{ source('raw', 'role') }} r left join {{ source('raw', 'employer') }} e on e.id = r.employer_id where e.id is null
    union all select 'role_achievement.role_id', a.id from {{ source('raw', 'role_achievement') }} a left join {{ source('raw', 'role') }} r on r.id = a.role_id where r.id is null
    union all select 'skill.skill_category_id', s.id from {{ source('raw', 'skill') }} s left join {{ source('raw', 'skill_category') }} c on c.id = s.skill_category_id where c.id is null
    union all select 'person_skill.person_id', ps.id from {{ source('raw', 'person_skill') }} ps left join {{ source('raw', 'person') }} p on p.id = ps.person_id where p.id is null
    union all select 'person_skill.skill_id', ps.id from {{ source('raw', 'person_skill') }} ps left join {{ source('raw', 'skill') }} s on s.id = ps.skill_id where s.id is null
    union all select 'role_skill.role_id', rs.id from {{ source('raw', 'role_skill') }} rs left join {{ source('raw', 'role') }} r on r.id = rs.role_id where r.id is null
    union all select 'role_skill.skill_id', rs.id from {{ source('raw', 'role_skill') }} rs left join {{ source('raw', 'skill') }} s on s.id = rs.skill_id where s.id is null
    union all select 'education.person_id', e.id from {{ source('raw', 'education') }} e left join {{ source('raw', 'person') }} p on p.id = e.person_id where p.id is null
    union all select 'certification.person_id', c.id from {{ source('raw', 'certification') }} c left join {{ source('raw', 'person') }} p on p.id = c.person_id where p.id is null
    union all select 'project.person_id', pr.id from {{ source('raw', 'project') }} pr left join {{ source('raw', 'person') }} p on p.id = pr.person_id where p.id is null
    union all select 'project_skill.project_id', ps.id from {{ source('raw', 'project_skill') }} ps left join {{ source('raw', 'project') }} p on p.id = ps.project_id where p.id is null
    union all select 'project_skill.skill_id', ps.id from {{ source('raw', 'project_skill') }} ps left join {{ source('raw', 'skill') }} s on s.id = ps.skill_id where s.id is null
), invalid_dates as (
    select 'role' as table_name, id as row_id from {{ source('raw', 'role') }} where end_date < start_date
    union all select 'education', id from {{ source('raw', 'education') }} where end_year < start_year
    union all select 'project', id from {{ source('raw', 'project') }} where end_year < start_year
)
select * from invalid_references
union all
select concat(table_name, '.date_order'), row_id from invalid_dates
