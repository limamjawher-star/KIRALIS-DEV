CREATE FUNCTION public.customer_directory_page(p_agency_id uuid,p_page integer DEFAULT 1,p_type text DEFAULT 'all',p_sort text DEFAULT 'newest',p_search text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE q text:=lower(btrim(coalesce(p_search,''))); phone_query text; n bigint; page_no integer; result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_active_agency_member(p_agency_id) THEN RAISE EXCEPTION 'Agency access denied' USING ERRCODE='42501'; END IF;
 IF p_page IS NULL OR p_page NOT BETWEEN 1 AND 1000000 OR p_type IS NULL OR p_type NOT IN ('all','individual','corporate') OR p_sort IS NULL OR p_sort NOT IN ('newest','oldest','name_asc','name_desc') OR char_length(q)>120 THEN RAISE EXCEPTION 'Invalid customer filters' USING ERRCODE='22023'; END IF;
 phone_query:=CASE WHEN q ~ '^[+0-9 ().-]+$' THEN regexp_replace(q,'[^0-9]','','g') ELSE '' END;
 WITH filtered AS MATERIALIZED (
 SELECT c.id,c.agency_id,c.customer_type,c.full_name,c.company_name,c.email,c.phone,c.address,c.city,c.country_code,c.notes,c.created_by,c.created_at,c.updated_at
 FROM public.customers c WHERE c.agency_id=p_agency_id AND (p_type='all' OR c.customer_type::text=p_type)
 AND (q='' OR (phone_query<>'' AND strpos(regexp_replace(c.phone,'[^0-9]','','g'),phone_query)>0)
 OR NOT EXISTS(SELECT 1 FROM regexp_split_to_table(q,'[[:space:]]+') AS term WHERE strpos(lower(concat_ws(' ',c.full_name,c.phone,c.email,c.company_name,c.city)),term)=0))
 ), summary AS (
 SELECT count(*) total,count(*) FILTER(WHERE customer_type='individual') individual,count(*) FILTER(WHERE customer_type='corporate') corporate,count(*) FILTER(WHERE email IS NOT NULL AND btrim(email)<>'') with_email FROM public.customers WHERE agency_id=p_agency_id
 ), counts AS (SELECT count(*) n FROM filtered), clamped AS (SELECT n,least(p_page,greatest(1,ceil(n::numeric/25)::integer)) page FROM counts), page_rows AS (
 SELECT f.* FROM filtered f ORDER BY CASE WHEN p_sort='newest' THEN created_at END DESC,CASE WHEN p_sort='oldest' THEN created_at END ASC,CASE WHEN p_sort='name_asc' THEN lower(full_name) END ASC,CASE WHEN p_sort='name_desc' THEN lower(full_name) END DESC,id LIMIT 25 OFFSET ((SELECT page FROM clamped)-1)*25
 )
 SELECT jsonb_build_object('agencyId',p_agency_id,'page',c.page,'count',c.n,'summary',jsonb_build_object('totalCount',s.total,'individualCount',s.individual,'corporateCount',s.corporate,'withEmailCount',s.with_email),'customers',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY CASE WHEN p_sort='newest' THEN r.created_at END DESC,CASE WHEN p_sort='oldest' THEN r.created_at END ASC,CASE WHEN p_sort='name_asc' THEN lower(r.full_name) END ASC,CASE WHEN p_sort='name_desc' THEN lower(r.full_name) END DESC,r.id) FROM page_rows r),'[]'::jsonb)) INTO result FROM clamped c CROSS JOIN summary s;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.customer_directory_page(uuid,integer,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.customer_directory_page(uuid,integer,text,text,text) TO authenticated;