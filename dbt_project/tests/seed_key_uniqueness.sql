-- Every seed row has a stable surrogate key; relationship tables also have
-- one row per relationship so joins cannot silently multiply output rows.
with duplicate_keys as (
    {% for name in ['person', 'contact_method', 'social_profile', 'employer', 'role',
                    'role_achievement', 'skill_category', 'skill', 'person_skill', 'role_skill',
                    'education', 'certification', 'project', 'project_skill'] %}
    select '{{ name }}' as table_name, cast(id as varchar) as key_value, count(*) as row_count
    from {{ source('raw', name) }}
    group by id having id is null or count(*) > 1
    {% if not loop.last %} union all {% endif %}
    {% endfor %}
), duplicate_relationships as (
    select 'person_skill(person_id, skill_id)' as table_name, concat(cast(person_id as varchar), ':', cast(skill_id as varchar)) as key_value, count(*) as row_count
    from {{ source('raw', 'person_skill') }} group by person_id, skill_id having count(*) > 1
    union all select 'role_skill(role_id, skill_id)', concat(cast(role_id as varchar), ':', cast(skill_id as varchar)), count(*)
    from {{ source('raw', 'role_skill') }} group by role_id, skill_id having count(*) > 1
    union all select 'project_skill(project_id, skill_id)', concat(cast(project_id as varchar), ':', cast(skill_id as varchar)), count(*)
    from {{ source('raw', 'project_skill') }} group by project_id, skill_id having count(*) > 1
)
select * from duplicate_keys
union all
select * from duplicate_relationships
