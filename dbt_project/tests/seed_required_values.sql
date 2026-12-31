with missing_values as (
    select 'person.id' as column_name, cast(id as varchar) as row_key from {{ source('raw', 'person') }} where id is null
    union all select 'person.full_name', cast(id as varchar) from {{ source('raw', 'person') }} where full_name is null or trim(full_name) = ''
    union all select 'employer.id', cast(id as varchar) from {{ source('raw', 'employer') }} where id is null
    union all select 'role.id', cast(id as varchar) from {{ source('raw', 'role') }} where id is null
    union all select 'role.person_id', cast(id as varchar) from {{ source('raw', 'role') }} where person_id is null
    union all select 'role.employer_id', cast(id as varchar) from {{ source('raw', 'role') }} where employer_id is null
    union all select 'role.title', cast(id as varchar) from {{ source('raw', 'role') }} where title is null or trim(title) = ''
    union all select 'role.start_date', cast(id as varchar) from {{ source('raw', 'role') }} where start_date is null
    union all select 'skill.id', cast(id as varchar) from {{ source('raw', 'skill') }} where id is null
    union all select 'skill.name', cast(id as varchar) from {{ source('raw', 'skill') }} where name is null or trim(name) = ''
    union all select 'education.person_id', cast(id as varchar) from {{ source('raw', 'education') }} where person_id is null
    union all select 'project.person_id', cast(id as varchar) from {{ source('raw', 'project') }} where person_id is null
)
select * from missing_values
