with cardinalities as (
    select 'current role count' as check_name,
           count(*) as actual_rows,
           1 as expected_rows
    from {{ source('raw', 'role') }}
    where is_current

    union all
    select 'mart profile vs person', (select count(*) from {{ ref('mart__profile') }}), (select count(*) from {{ source('raw', 'person') }})
    union all
    select 'mart cv vs person', (select count(*) from {{ ref('mart__cv') }}), (select count(*) from {{ source('raw', 'person') }})
    union all
    select 'mart timeline vs role', (select count(*) from {{ ref('mart__timeline') }}), (select count(*) from {{ source('raw', 'role') }})
    union all
    select 'mart education vs education seed', (select count(*) from {{ ref('mart__education') }}), (select count(*) from {{ source('raw', 'education') }})
    union all
    select 'mart projects vs project seed', (select count(*) from {{ ref('mart__projects') }}), (select count(*) from {{ source('raw', 'project') }})
    union all
    select 'mart skills vs person_skill', (select count(*) from {{ ref('mart__skills') }}), (select count(*) from {{ source('raw', 'person_skill') }})
)
select * from cardinalities where actual_rows <> expected_rows
