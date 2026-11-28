BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
CREATE TABLE kiralis_private.support_requests(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE RESTRICT,
 request_key uuid NOT NULL,
 created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 category text NOT NULL CHECK(category IN ('onboarding','billing','technical','data','other')),
 subject text NOT NULL CHECK(char_length(subject) BETWEEN 3 AND 100),
 description text NOT NULL CHECK(char_length(description) BETWEEN 10 AND 1500),
 status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved')),
 resolution text CHECK(char_length(resolution) BETWEEN 3 AND 1000),
 resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 resolved_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(agency_id,request_key),
 CHECK((status='open' AND resolution IS NULL AND resolved_at IS NULL) OR (status='resolved' AND resolution IS NOT NULL AND resolved_at IS NOT NULL))
);
ALTER TABLE kiralis_private.support_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON kiralis_private.support_requests FROM PUBLIC,anon,authenticated;
CREATE INDEX support_agency_date_idx ON kiralis_private.support_requests(agency_id,created_at DESC,id);
CREATE INDEX support_created_by_idx ON kiralis_private.support_requests(created_by);
CREATE INDEX support_resolved_by_idx ON kiralis_private.support_requests(resolved_by);
CREATE INDEX support_open_date_idx ON kiralis_private.support_requests(created_at,id) WHERE status='open';

-- Support intentionally remains available during restricted subscription access.
CREATE FUNCTION public.create_support_request(p_agency_id uuid,p_request_key uuid,p_category text,p_subject text,p_description text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $support$
DECLARE result uuid; existing kiralis_private.support_requests; title text:=btrim(p_subject); detail text:=btrim(p_description);
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_agency_role(p_agency_id,ARRAY['owner']::public.agency_role[]) THEN RAISE EXCEPTION 'Agency owner required' USING ERRCODE='42501'; END IF;
 IF p_request_key IS NULL OR p_category IS NULL OR p_category NOT IN ('onboarding','billing','technical','data','other') OR title IS NULL OR char_length(title) NOT BETWEEN 3 AND 100 OR detail IS NULL OR char_length(detail) NOT BETWEEN 10 AND 1500 THEN RAISE EXCEPTION 'Invalid support request' USING ERRCODE='22023'; END IF;
 -- Serializes quota checks across direct RPC and app requests.
 PERFORM 1 FROM public.agency_subscriptions WHERE agency_id=p_agency_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Subscription unavailable' USING ERRCODE='P0002'; END IF;
 IF NOT public.has_agency_role(p_agency_id,ARRAY['owner']::public.agency_role[]) THEN RAISE EXCEPTION 'Agency owner required' USING ERRCODE='42501'; END IF;
 SELECT * INTO existing FROM kiralis_private.support_requests WHERE agency_id=p_agency_id AND request_key=p_request_key;
 IF FOUND THEN
  IF existing.category<>p_category OR existing.subject<>title OR existing.description<>detail THEN RAISE EXCEPTION 'Request key already used' USING ERRCODE='23505'; END IF;
  RETURN existing.id;
 END IF;
 IF (SELECT count(*) FROM kiralis_private.support_requests WHERE agency_id=p_agency_id AND (status='open' OR created_at>now()-interval '24 hours'))>=10 THEN RAISE EXCEPTION 'Support request limit reached' USING ERRCODE='23514'; END IF;
 INSERT INTO kiralis_private.support_requests(agency_id,request_key,created_by,category,subject,description)
 VALUES(p_agency_id,p_request_key,auth.uid(),p_category,title,detail) RETURNING id INTO result;
 RETURN result;
END $support$;
REVOKE ALL ON FUNCTION public.create_support_request(uuid,uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_support_request(uuid,uuid,text,text,text) TO authenticated;

CREATE FUNCTION public.list_support_requests(p_agency_id uuid,p_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $list$
DECLARE output jsonb;
BEGIN
 IF p_agency_id IS NULL THEN
  IF NOT kiralis_private.is_platform_administrator() THEN RAISE EXCEPTION 'Platform administrator with MFA required' USING ERRCODE='42501'; END IF;
 ELSIF NOT public.has_agency_role(p_agency_id,ARRAY['owner']::public.agency_role[]) THEN RAISE EXCEPTION 'Agency owner required' USING ERRCODE='42501'; END IF;
 IF p_offset IS NULL OR p_offset<0 OR p_offset>1000000 THEN RAISE EXCEPTION 'Invalid page' USING ERRCODE='22023'; END IF;
 SELECT jsonb_build_object('total',(SELECT count(*) FROM kiralis_private.support_requests WHERE p_agency_id IS NULL OR agency_id=p_agency_id),
 'rows',COALESCE((SELECT jsonb_agg(to_jsonb(r) ORDER BY (r.status='open') DESC,r.created_at DESC,r.id) FROM
 (SELECT t.id,t.agency_id,a.name AS agency_name,t.category,t.subject,t.description,t.status,t.resolution,t.resolved_at,t.created_at
 FROM kiralis_private.support_requests t JOIN public.agencies a ON a.id=t.agency_id
 WHERE p_agency_id IS NULL OR t.agency_id=p_agency_id ORDER BY (t.status='open') DESC,t.created_at DESC,t.id LIMIT 25 OFFSET p_offset) r),'[]'::jsonb))
 INTO output; RETURN output;
END $list$;
REVOKE ALL ON FUNCTION public.list_support_requests(uuid,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_support_requests(uuid,integer) TO authenticated;

CREATE FUNCTION public.resolve_support_request(p_id uuid,p_resolution text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $resolve$
DECLARE result uuid; detail text:=btrim(p_resolution);
BEGIN
 IF NOT kiralis_private.is_platform_administrator() THEN RAISE EXCEPTION 'Platform administrator with MFA required' USING ERRCODE='42501'; END IF;
 IF detail IS NULL OR char_length(detail) NOT BETWEEN 3 AND 1000 THEN RAISE EXCEPTION 'Invalid resolution' USING ERRCODE='22023'; END IF;
 UPDATE kiralis_private.support_requests SET status='resolved',resolution=detail,resolved_by=auth.uid(),resolved_at=now() WHERE id=p_id AND status='open' RETURNING id INTO result;
 IF NOT FOUND THEN RAISE EXCEPTION 'Request already resolved or unavailable' USING ERRCODE='40001'; END IF;
 RETURN result;
END $resolve$;
REVOKE ALL ON FUNCTION public.resolve_support_request(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_support_request(uuid,text) TO authenticated;
COMMIT;
